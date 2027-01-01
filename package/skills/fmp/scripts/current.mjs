// First Motion Protocol · Frank Sharpe · MIT
// Version metadata only. No install, source body, remote executable, login or polling daemon.
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {digest,stableJSON} from './engine.mjs'
import {memoryPolicy as policy} from './memory-port.mjs'
import {gains} from './gains.mjs'
import {need,id,journal,load,commit} from './dev-workspace.mjs'
const hash=x=>digest(stableJSON(x))
function fileFor(root,write=false){
 const key=journal(root,write);return key?key+'.sources':null
}
const text=x=>typeof x==='string'?x.toWellFormed():''
export function sourceURL(kind,name){
 need(typeof name==='string'&&name.length<160,'Missing public package name')
 return policy(46,{kind:typeof kind==='string'?kind:'',name})
}
function sources(db,now,options){
 return policy(45,{tasks:db.tasks,now,...options})
}
function view(db,now){
 const {states}=sources(db,now)
 return {revision:db.revision,sources:db.tasks.map((s,i)=>({id:s.id,name:s.name,kind:s.kind,baseline:s.baseline,seen:s.seen,
   status:states[i].status,checkedAt:s.checked?new Date(s.checked).toISOString():null,hours:s.hours,
   next:states[i].next,planned:s.plan?.roster.length,comparison:s.proof?.summary,previous:s.previous,selection:s.lastSelection}))}
}
export function freshness(root){
 const db=load(fileFor(root))
 return db?sources(db,Date.now()).notice:''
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
 const {seen,etag}=policy(128,{kind:s.kind,head:text(data[0]?.sha),release:text(data.tag_name),
  package:text(data.version),python:text(data.info?.version),etag:text(res.headers.get('etag'))})
 if(s.seen!==seen){delete s.plan;delete s.proof}
 Object.assign(s,{seen,etag})
}
function adapter(argv,root){
 need(argv.length===2&&argv[0]&&argv[1],'Supply a trusted local interpreter and adapter file only')
 const file=path.resolve(root,argv[1]),st=fs.lstatSync(file)
 need(st.isFile()&&st.size<=1048576,'Use a small local adapter')
 return hash([argv[0],file,digest(fs.readFileSync(file))])
}
function compare(s,steps,argv,root,timer=()=>performance.now()){
 need(steps.length,'Invalid comparison plan')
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
 for(const {index,repeat,reverse} of steps){
  const {id,input}=roster[index]
  let a,b
  if(reverse){b=run(input,s.seen);a=run(input,s.baseline)}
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
  const list=sources(db,now,{key,force:args.includes('--force'),entry:!!env.entry}).refresh.map(i=>db.tasks[i])
  if(!list.length)return {...view(db,now),requests:0}
  for(const row of list){
   row.attempt=now
   try{await poll(row,env);row.checked=now;row.failed=false}
   catch{row.failed=true;delete row.proof}
  }
  commit(file,rev,db);return {...view(db,now),requests:list.length}
 }
 const {kind,name,hours=24,roster,repeats=3}=x
 const pairs=s?.plan?.repeats
 const change=policy(127,{op,key,tasks:db.tasks,now,current:x.revision===rev,
  kind:text(kind),name:typeof name==='string'?text(name):null,hours:Number.isSafeInteger(hours)?hours:0,
  baseline:text(x.baseline),previous:s?.previous,explicit:args[2]==='--',requested:text(x.version),
  digest:op==='select'&&s?.plan?hash(s.plan):'',count:Array.isArray(s?.plan?.roster)?s.plan.roster.length:0,
  repeats:Number.isSafeInteger(pairs)&&pairs>0?pairs:0})
 if(change.add)db.tasks.push(change.add)
 else if(op==='forget')db.tasks=db.tasks.filter(t=>t!==s)
 else if(op==='rollback')s.baseline=s.previous
 else if(op==='plan'){
  need(Array.isArray(roster)&&roster.length*repeats<=96&&Buffer.byteLength(JSON.stringify(roster))<=65536,'Use at most 96 comparisons and 64 KiB of non-sensitive inputs')
  gains({scope:s.id,roster,repeats,observations:[]})
  s.plan={roster,repeats,baseline:s.baseline,version:s.seen}
 }else if(op==='compare'){
  try{
   const r=compare(s,change.steps,args.slice(3),root,env.timer)
   s.proof={...r.proof,at:env.now()};report=r.report
  }catch{delete s.proof;commit(file,rev,db);throw Error('Comparison incomplete. Evidence withdrawn. Check the local adapter and case budget.')}
 }else if(op==='select'){
  need(args[2]==='--'&&s.proof.identity===adapter(args.slice(3),root),'Adapter changed. Supply the same adapter to confirm evidence.')
  s.lastSelection={from:s.baseline,to:s.seen,at:now,proof:s.proof,by:id(x.by)}
  s.previous=s.baseline;s.baseline=s.seen
 }
 for(const field of change.clear)delete s[field]
 commit(file,rev,db)
 return {...view(db,now),report}
}
