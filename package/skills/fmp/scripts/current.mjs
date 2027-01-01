// First Motion Protocol · Frank Sharpe · MIT
// Version metadata only. No install, source body, remote executable, login or polling daemon.
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {digest} from './engine.mjs'
import {hash} from './history.mjs'
import {memoryPolicy as policy} from './memory-port.mjs'
import {gains} from './gains.mjs'
import {measure} from './advisor.mjs'
import {need,id,journal,load,commit} from './dev-workspace.mjs'
function fileFor(root,write=false){
 const key=journal(root,write);return key?key+'.sources':null
}
const text=x=>typeof x==='string'?x.toWellFormed():''
export function sourceURL(kind,name){
 need(typeof name==='string'&&name.length<160,'Missing public package name')
 return policy(46,{kind:typeof kind==='string'?kind:'',name})
}
function view(db,now){
 const sources=policy(472,{tasks:db.tasks,now},4194304)
 for(const s of sources){
  s.checkedAt=s.checkedAt?new Date(s.checkedAt).toISOString():null
  for(const k of ['seen','planned','comparison','previous','selection'])s[k]??=undefined
 }
 return {revision:db.revision,sources}
}
export function freshness(root){
 const db=load(fileFor(root))
 return db?policy(45,{tasks:db.tasks,now:Date.now()}).notice:''
}
async function poll(s,env,url,{options,timeout,maximum}){
 const headers={...options.headers}
 if(s.etag)headers['If-None-Match']=s.etag
 const res=await env.fetch(url,{...options,headers,signal:AbortSignal.timeout(timeout)})
 if(res.status===304)return {cached:true}
 need(res.status===200&&res.body,'Version lookup unavailable')
 const parts=[];let total=0
 for await(const b of res.body){total+=b.length;need(total<=maximum,'Metadata exceeds limit');parts.push(b)}
 const data=JSON.parse(Buffer.concat(parts).toString('utf8'))
 return {metadata:{kind:s.kind,head:text(data[0]?.sha),release:text(data.tag_name),
  package:text(data.version),python:text(data.info?.version),etag:text(res.headers.get('etag'))}}
}
function update(source,{patch,clear}){
 Object.assign(source,patch)
 for(const field of clear)delete source[field]
}
function adapter(argv,root){
 need(argv.length===2&&argv[0]&&argv[1],'Supply a trusted local interpreter and adapter file only')
 const file=path.resolve(root,argv[1]),st=fs.lstatSync(file)
 need(st.isFile()&&st.size<=1048576,'Use a small local adapter')
 return hash([argv[0],file,digest(fs.readFileSync(file))])
}
function compare(s,{steps,options,budget,timeout,maximum},argv,root,timer=()=>performance.now()){
 need(steps.length,'Invalid comparison plan')
 const identity=adapter(argv,root)
 const {roster,repeats}=s.plan,observations=[]
 const end=Date.now()+budget
 function run(input,v){
  need(Date.now()<end,'Comparison budget exhausted')
  const start=timer()
  const r=spawnSync(argv[0],[argv[1]],{input:JSON.stringify({input,version:v}),cwd:root,...options,timeout:Math.min(timeout,Math.max(1,end-Date.now()))})
  need(!r.error&&!r.signal&&r.status===0,'Adapter failed or timed out')
  const answer=JSON.parse(r.stdout)
  return [answer,timer()-start]
 }
 let size=0
 for(const {index,repeat,order} of steps){
  const {id,input}=roster[index]
  const {baseline:a,seen:b}=Object.fromEntries(order.map(k=>[k,run(input,s[k])]))
  size+=Buffer.byteLength(JSON.stringify([a,b]));need(size<maximum,'Comparison result budget exceeded')
  observations.push({id,input,repeat,before:a[0],after:b[0],beforeMs:a[1],afterMs:b[1]})
 }
 need(identity===adapter(argv,root),'Adapter changed during comparison')
 const {report,summary}=measure(14,{scope:s.id,roster,repeats,observations},observations)
 return {report,proof:{identity,plan:hash(s.plan),passed:summary.all,summary,record:hash(observations)}}
}
export async function current(args,x={},root=process.cwd(),env={fetch:globalThis.fetch,now:Date.now}){
 const [op='status',key]=args,now=env.now()
 const file=fileFor(root,op!=='status')
 const db=load(file)||{schema:1,revision:0,tasks:[]},rev=db.revision
 if(op==='status')return view(db,now)
 let s=db.tasks.find(row=>row.id===key),report
 if(op==='refresh'){
  const plan=policy(590,{tasks:db.tasks,now,key,force:args.includes('--force'),entry:!!env.entry})
  for(const {index,url} of plan.jobs){
   const row=db.tasks[index],reply=url&&await poll(row,env,url,plan).catch(()=>null)
   update(row,policy(471,{now,seen:row.seen,etag:!!row.etag,...reply}))
  }
  if(plan.jobs.length)commit(file,rev,db)
  return {...view(db,now),requests:plan.jobs.length}
 }
 const {kind,name,hours=24,roster,repeats=3}=x
 const change=policy(591,{op,key,tasks:db.tasks,now,current:x.revision===rev,
  kind:text(kind),name:typeof name==='string'?text(name):null,hours:Number.isSafeInteger(hours)?hours:0,
  baseline:text(x.baseline),explicit:args[2]==='--',requested:text(x.version),
  digest:op==='select'&&s?.plan?hash(s.plan):''})
 if(change.add)db.tasks.push(change.add)
 else if(op==='forget')db.tasks.splice(change.index,1)
 else if(op==='plan'){
  need(Array.isArray(roster)&&roster.length*repeats<=96&&Buffer.byteLength(JSON.stringify(roster))<=65536,'Use at most 96 comparisons and 64 KiB of non-sensitive inputs')
  gains({scope:s.id,roster,repeats,observations:[]})
  s.plan={roster,repeats,...change.plan}
 }else if(op==='compare'){
  try{
   const r=compare(s,change,args.slice(3),root,env.timer)
   s.proof={...r.proof,at:env.now()};report=r.report
  }catch{delete s.proof;commit(file,rev,db);throw Error('Comparison incomplete. Evidence withdrawn. Check the local adapter and case budget.')}
 }else if(op==='select'){
  need(args[2]==='--'&&s.proof.identity===adapter(args.slice(3),root),'Adapter changed. Supply the same adapter to confirm evidence.')
  s.lastSelection={...change.selection,proof:s.proof,by:id(x.by)}
 }
 if(s)update(s,change)
 commit(file,rev,db)
 return {...view(db,now),report}
}
