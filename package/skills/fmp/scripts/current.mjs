// First Move Protocol · Frank Sharpe · MIT
// Version metadata only. No install, source body, remote executable, login or polling daemon.
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {digest,stableJSON} from './engine.mjs'
import {gains} from './gains.mjs'
import {need,id,journal,load,commit} from './dev-workspace.mjs'
const hash=x=>digest(stableJSON(x))
function fileFor(root,write=false){
 const key=journal(root,write);return key?key+'.sources':null
}
function version(v){
 need(typeof v==='string'&&/^[0-9a-z][a-z0-9_.+@/:-]{0,126}$/i.test(v),'Invalid version tag')
 return v
}
export function sourceURL(kind,name){
 need(typeof name==='string'&&name.length<160,'Missing public package name')
 if(kind==='github-release'||kind==='github-head'){
  need(/^[a-z0-9][a-z0-9-]*\/[a-z0-9_][a-z0-9_.-]*$/i.test(name),'Use a public owner/repository')
  return 'https://api.github.com/repos/'+name+(kind==='github-release'?'/releases/latest':'/commits?per_page=1')
 }
 if(kind==='npm'){
  need(/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(name),'Invalid npm name')
  return 'https://registry.npmjs.org/'+name.replace('/','%2F')+'/latest'
 }
 need(kind==='pypi'&&/^[a-z0-9][a-z0-9_.-]*$/i.test(name),'Choose GitHub release, GitHub head, npm or PyPI')
 return 'https://pypi.org/pypi/'+name+'/json'
}
function status(s,now){
 if(s.failed)return 'unknown'
 if(!s.checked||now<s.checked||now-s.checked>=s.hours*3600000)return 'due'
 return s.baseline===s.seen?'current':'candidate'
}
function view(db,now){
 return {revision:db.revision,sources:db.tasks.map(s=>({id:s.id,name:s.name,kind:s.kind,baseline:s.baseline,seen:s.seen,
   status:status(s,now),checkedAt:s.checked?new Date(s.checked).toISOString():null,hours:s.hours,
   next:status(s,now)==='candidate'?(s.proof?.passed?'Review the comparison before selection.':'Test a candidate in isolation with a reserved case.'):'Keep the working version.',
   planned:s.plan?.roster.length,comparison:s.proof?.summary,previous:s.previous,selection:s.lastSelection}))}
}
export function freshness(root){
 const db=load(fileFor(root));if(!db)return ''
 const labels=db.tasks.map(s=>status(s,Date.now())).filter(a=>a!=='current')
 return labels.length?'FMP source checks: '+['due','candidate','unknown'].filter(x=>labels.includes(x)).map(x=>labels.filter(y=>y===x).length+' '+x).join(', ')+'. See current status. Keep the working versions until verified.':''
}
async function poll(s,env){
 const url=sourceURL(s.kind,s.name)
 const headers={'User-Agent':'FMP-version-check','Accept':'application/json'}
 if(s.etag)headers['If-None-Match']=s.etag
 const res=await env.fetch(url,{headers,redirect:'error',credentials:'omit',signal:AbortSignal.timeout(env.entry?2000:8000)})
 if(res.status===304){need(s.seen&&s.etag,'No cached version');return}
 need(res.status===200&&res.body,'Version lookup unavailable')
 const parts=[];let total=0
 for await(const b of res.body){total+=b.length;need(total<=2097152,'Metadata exceeds limit');parts.push(b)}
 const data=JSON.parse(Buffer.concat(parts).toString('utf8'))
 const next=version(s.kind==='github-head'?data[0]?.sha:s.kind==='github-release'?data.tag_name:s.kind==='pypi'?data.info?.version:data.version)
 if(s.seen!==next){delete s.plan;delete s.proof}
 s.seen=next
 const etag=res.headers.get('etag')
 s.etag=etag&&/^[\x20-\x7e]{1,255}$/.test(etag)?etag:null
}
function adapter(argv,root){
 need(argv.length===2&&argv[0]&&argv[1],'Supply a trusted local interpreter and adapter file only')
 const file=path.resolve(root,argv[1]),st=fs.lstatSync(file)
 need(st.isFile()&&st.size<=1048576,'Use a small local adapter')
 return hash([argv[0],file,digest(fs.readFileSync(file))])
}
function compare(s,argv,root,timer=()=>performance.now()){
 const identity=adapter(argv,root)
 const {roster,repeats}=s.plan,observations=[]
 let left=0,right=0
 const end=Date.now()+90000
 function run(input,v){
  need(Date.now()<end,'Comparison budget exhausted')
  const start=timer()
  const r=spawnSync(argv[0],[argv[1]],{input:JSON.stringify({input,version:v}),cwd:root,encoding:'utf8',maxBuffer:524288,timeout:Math.min(8000,Math.max(1,end-Date.now())),killSignal:'SIGKILL',shell:false})
  need(!r.error&&!r.signal&&r.status===0,'Adapter failed or timed out')
  const answer=JSON.parse(r.stdout)
  return [answer,timer()-start]
 }
 let size=0
 for(let repeat=1;repeat<=repeats;repeat++)for(const item of roster){
  const {id,input}=item
  let a,b
  if(observations.length%2){b=run(input,s.seen);a=run(input,s.baseline)}
  else{a=run(input,s.baseline);b=run(input,s.seen)}
  left+=a[1];right+=b[1]
  size+=Buffer.byteLength(JSON.stringify([a,b]));need(size<4194304,'Comparison result budget exceeded')
  observations.push({id,input,repeat,before:a[0],after:b[0],beforeMs:a[1],afterMs:b[1]})
 }
 need(identity===adapter(argv,root),'Adapter changed during comparison')
 const report=gains({scope:s.id,roster,repeats,observations})
 const summary={total:report.total,wins:report.wins,all:report.allObservedGained,reasons:report.reasons,beforeMs:left,afterMs:right,elapsedRatio:left/right}
 return {report,proof:{identity,plan:hash(s.plan),passed:report.allObservedGained,summary,record:hash(observations)}}
}
export async function current(args,x={},root=process.cwd(),env={fetch:globalThis.fetch,now:Date.now}){
 const [op='status',key]=args,now=env.now()
 const file=fileFor(root,op!=='status')
 const db=load(file)||{schema:1,revision:0,tasks:[]},rev=db.revision
 if(op==='status')return view(db,now)
 let s=db.tasks.find(row=>row.id===key),report
 if(op==='refresh'){
  need(!key||s||key==='--force','Unknown source')
  const force=args.includes('--force')
  const eligible=db.tasks.filter(row=>(!s||row===s)&&(force||['unknown','due'].includes(status(row,now))))
  const list=env.entry?eligible.filter(row=>!row.attempt||now-row.attempt>=900000).slice(0,1):eligible
  if(!list.length)return {...view(db,now),requests:0}
  for(const row of list){
   row.attempt=now
   try{await poll(row,env);row.checked=now;row.failed=false}
   catch{row.failed=true;delete row.proof}
  }
  commit(file,rev,db);return {...view(db,now),requests:list.length}
 }
 need(x.revision===rev,'Stale source revision. Refresh status.')
 if(op==='watch'){
  need(!s&&db.tasks.length<12,'Duplicate watch or 12 source limit')
  const {kind,name,hours=24}=x;sourceURL(kind,name)
  need(Number.isInteger(hours)&&hours>=1&&hours<=720,'Use a refresh interval of 1 to 720 hours')
  db.tasks.push({id:id(key),kind,name,hours,baseline:version(x.baseline)})
 }else{
  need(s,'Unknown watch')
  if(op==='forget')db.tasks=db.tasks.filter(t=>t!==s)
  else if(op==='rollback'){
   need(s.previous,'No previous selection');s.baseline=s.previous;delete s.previous;delete s.plan;delete s.proof
  }else{
   need(status(s,now)==='candidate','Refresh first and compare a distinct candidate')
   if(op==='plan'){
    const {roster,repeats=3}=x
    need(Array.isArray(roster)&&roster.length*repeats<=96&&Buffer.byteLength(JSON.stringify(roster))<=65536,'Use at most 96 comparisons and 64 KiB of non-sensitive inputs')
    gains({scope:s.id,roster,repeats,observations:[]})
    s.plan={roster,repeats,baseline:s.baseline,version:s.seen};delete s.proof
   }else if(op==='compare'){
    need(s.plan&&args[2]==='--','Register the cases first and supply an explicit adapter')
    try{
     const r=compare(s,args.slice(3),root,env.timer)
     s.proof={...r.proof,at:env.now()};report=r.report
    }catch(err){delete s.proof;commit(file,rev,db);throw Error('Comparison incomplete. Evidence withdrawn. Check the local adapter and case budget.')}
   }else if(op==='select'){
    need(x.version===s.seen&&s.proof?.passed&&s.plan?.version===s.seen&&s.plan.baseline===s.baseline&&s.proof.plan===hash(s.plan)&&s.proof.at<=now&&now-s.proof.at<s.hours*3600000,'Current passing evidence for this version and plan is required')
    need(args[2]==='--'&&s.proof.identity===adapter(args.slice(3),root),'Adapter changed. Supply the same adapter to confirm evidence.')
    s.lastSelection={from:s.baseline,to:s.seen,at:now,proof:s.proof,by:id(x.by)}
    s.previous=s.baseline;s.baseline=s.seen;delete s.plan;delete s.proof
   }else throw Error('Unknown source action')
  }
 }
 commit(file,rev,db)
 return {...view(db,now),report}
}
