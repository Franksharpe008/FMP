"""Frank Sharpe · FMP · MIT. Optional local benchmark. Runs only the bundled programs below."""
import argparse, json, os, pathlib, shutil, statistics, subprocess, tempfile, time
from pathlib import Path
root=Path(__file__).resolve().parents[2]
cli=root/'skills/fmp/scripts/fmp.mjs'
def adapt(job):
 return json.loads(subprocess.check_output(['node',cli,'adapt'],input=json.dumps(job),text=True))
# Each program reads two lines of single-space separated ASCII record IDs.
pairs={
'python':('py','''import time
a=input().split()
b=input().split()
start=time.perf_counter_ns()
ACTION
t=(time.perf_counter_ns()-start)/1e6
print(t)
print(*out)''','out=[k for k in b if k not in a]','index=set(a)\nout=[k for k in b if k not in index]'),
'javascript':('mjs','''import fs from "node:fs"
const [a,b]=fs.readFileSync(0,"utf8").trim().split("\\n").map(s=>s.split(" "))
const start=performance.now()
ACTION
console.log(performance.now()-start)
console.log(out.join(" "))''','const out=b.filter(k=>!a.includes(k))','const index=new Set(a),out=b.filter(k=>!index.has(k))'),
'ruby':('rb','''require "set"
a=gets.split
b=gets.split
start=Process.clock_gettime(Process::CLOCK_MONOTONIC)
ACTION
puts ((Process.clock_gettime(Process::CLOCK_MONOTONIC)-start)*1000)
puts out.join(" ")''','out=b.reject { |k| a.include?(k) }','index=a.to_set\nout=b.reject { |k| index.include?(k) }'),
'c++':('cpp','''#include <vector>
#include <iostream>
#include <string>
#include <sstream>
#include <chrono>
#include <algorithm>
#include <unordered_set>
using namespace std;
vector<string> readKeys(){string s;getline(cin,s);istringstream is(s);vector<string> v;while(is>>s)v.push_back(s);return v;}
int main(){auto a=readKeys(),b=readKeys(); vector<string> out;auto start=chrono::steady_clock::now();
ACTION
cout<<chrono::duration<double,milli>(chrono::steady_clock::now()-start).count()<<"\\n";for(const auto& k:out)cout<<k<<" ";cout<<"\\n";}''','for(const auto& k:b)if(std::find(a.begin(),a.end(),k)==a.end())out.push_back(k);','unordered_set<string> index(a.begin(),a.end());for(const auto& k:b)if(!index.count(k))out.push_back(k);'),
'rust':('rs','''use std::io::{self,BufRead};
fn main(){let stdin=io::stdin();let mut lines=stdin.lock().lines();let x=lines.next().unwrap().unwrap();let y=lines.next().unwrap().unwrap();let a:Vec<_>=x.split_whitespace().collect();let b:Vec<_>=y.split_whitespace().collect();let start=std::time::Instant::now();
ACTION
println!("{}\\n{}",start.elapsed().as_secs_f64()*1000.,out.join(" "));}''','let out:Vec<_>=b.into_iter().filter(|k|!a.contains(k)).collect();','let index:std::collections::HashSet<_>=a.into_iter().collect();let out:Vec<_>=b.into_iter().filter(|k|!index.contains(k)).collect();'),
'swift':('swift','''import Dispatch
let a=readLine()!.split(separator:" ").map(String.init)
let b=readLine()!.split(separator:" ").map(String.init)
let start=DispatchTime.now().uptimeNanoseconds
ACTION
print(Double(DispatchTime.now().uptimeNanoseconds-start)/1e6)
print(out.joined(separator:" "))''','let out=b.filter { !a.contains($0) }','let index=Set(a)\nlet out=b.filter { !index.contains($0) }')}
def bench(lang,folder):
 ext,fmt,original,alternative=pairs[lang]
 job=dict(language=lang,source=fmt.replace('ACTION',original),candidate=fmt.replace('ACTION',alternative))
 before=adapt(job)
 assert before['before']['signal']=='possible repeated lookup' and before['after']['signal']=='index present',before
 commands=[]
 for field in ['source','candidate']:
  file=folder/(field+'.'+ext)
  file.write_text(job[field])
  compiler={'c++':['clang++','-std=c++17','-O2'],'rust':['rustc','-O'],'swift':['swiftc','-O']}.get(lang)
  if compiler:
   exe=folder/(field+'-'+ext)
   subprocess.run([*compiler,file,'-o',exe],check=True,timeout=120)
   commands.append([exe])
  else:commands.append([{'python':'python3','ruby':'ruby','javascript':'node'}[lang],file])
 cases=[];full=[];hot=[]
 for j,n in enumerate([1000,2200,3500,2701]):
  keys=['id%05d'%k for k in range(n)]+['001','S','S']
  query=['k%d'%j,'s','1','001','S','s']+['id%05d'%((v*137+31*j)%n) if v%6 else 'extra%05d'%v for v in range(n)]
  expected=[k for k in query if k.startswith('extra') or k in ['s','1','k%d'%j]]
  text=' '.join(keys)+'\n'+' '.join(query)+'\n'
  case=dict(id='input'+str(j),input=dict(size=n,seed=j),expected=expected,runs=[])
  for rep in range(3):
   row={};wall=[0,0]
   for side in [(j+rep)%2,1-(j+rep)%2]:
    start=time.perf_counter_ns()
    lines=subprocess.check_output(commands[side],text=True,input=text,timeout=30).splitlines()
    wall[side]=(time.perf_counter_ns()-start)/1e6
    key=['before','after'][side]
    row[key+'Ms']=float(lines[0]);row[key]=lines[1].split()
    assert row[key]==expected
   full.append(wall);case['runs'].append(row)
   hot.append([row['beforeMs'],row['afterMs']])
  cases.append(case)
 job['evidence']=dict(sourceId=before['before']['id'],candidateId=before['after']['id'],language=lang,cases=cases[:-1],fresh=cases[-1])
 result=adapt(job)
 def ratio(rows):return round(sum(p[0] for p in rows)/sum(p[1] for p in rows),3)
 return dict(job=job,result=result,processMs=full,lookupRatio=ratio(hot),processRatio=ratio(full))
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('output');p.add_argument('languages',nargs='*');a=p.parse_args()
 out=Path(a.output);out.mkdir(exist_ok=False)
 for k in a.languages or list(pairs):
  if k not in pairs:raise ValueError(k)
  with tempfile.TemporaryDirectory() as td:
   result=bench(k,Path(td))
   (out/(k+'.json')).write_text(json.dumps(result)+'\n')
   print(k,result['result']['decision'],result['lookupRatio'],result['processRatio'],flush=True)
