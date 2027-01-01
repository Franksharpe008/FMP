// Scope and storage are supplied by the host. Never persist task text or user files.
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {digest,profile,stableJSON} from './engine.mjs'
import {memoryDirectory,readPrivate,resume} from './continuity.mjs'
import {resolveWork,ruleNames} from './resolve.mjs'
import {memoryPolicy} from './memory-port.mjs'
import {related} from './retrieval.mjs'
import {isDeepStrictEqual as same} from 'node:util'
const need=(v,m)=>{if(!v)throw Error(m)}
const hash=x=>digest(stableJSON(x))
// The validated price schema uses arrays of primitives. This fixed order
// serializes the same keys as stableJSON without walking every scalar twice.
function fieldDigest(id,x){
 if(id!=='prices')return hash(x)
 return digest(JSON.stringify({new:x.new,old:x.old,protected:x.protected,region:x.region,rows:x.rows}))
}
function context(cwd,first){
 const {project,person,work}=resume(cwd)
 const model=process.env.FMP_PROFILE,environment=process.env.FMP_ENVIRONMENT
 need(process.env.FMP_PERSON&&model&&environment,'Set explicit person, model and environment aliases')
 const scope=hash(['live-1',project,profile(model),profile(environment),person?.revision??null,work?.data?.goal??null,work?.data?.constraints??null])
 const file=path.join(memoryDirectory(),'live-'+scope+'.json')
 const old=readPrivate(file)
 if(old){
  const {checksum,...body}=old
  need(checksum===hash(body)&&body.scope===scope&&typeof body.version==='string'&&body.cards,'Invalid lesson record')
 }
 const cards=old?.cards??{}
 const view=first||old?memoryPolicy(230,{cards,now:Date.now(),...first}):null
 function commit(){
  const lock=file+'.lock',temp=file+'.'+randomUUID()
  fs.mkdirSync(lock,{mode:0o700})
  try{
   need((readPrivate(file)?.checksum??null)===(old?.checksum??null),'Stale lesson write')
   const body={scope,version:randomUUID(),cards}
   fs.writeFileSync(temp,JSON.stringify({...body,checksum:hash(body)}),{flag:'wx',mode:0o600})
   fs.renameSync(temp,file)
  }finally{fs.rmSync(temp,{force:true});fs.rmdirSync(lock)}
 }
 return {cards,commit,view}
}
// In a bounded host transaction, stage evidence and persist at the final audit.
export function journalFor(cwd,deferred=false){
 const {cards,commit}=context(cwd)
 const original=hash(cards)
 const observe=(jobs,records)=>{
  const batch={cards,jobs:jobs.map(j=>Object.keys(j.request.work?.input??{})),now:Date.now(),records:[]}
  for(const {request,value} of records){
   if(!value.result.checked)continue
   const samples=Object.entries(request.work.input).map(([id,input])=>({id,sample:fieldDigest(id,input),at:Date.now()}))
   batch.records.push({repaired:value.result.checked.repaired,samples})
  }
  const {retrieved,probed,learned,staged,probes}=memoryPolicy(230,batch)
  for(const {id,input,expected} of probes){
   need(same(resolveWork({input:{[id]:input}}).answer[id],expected),'Independent check failed')
  }
  if(learned.length){
   for(const id of learned)cards[id]=staged[id]
   if(!deferred)commit()
  }
  return {retrieved,probed,learned}
 }
 observe.flush=()=>{if(deferred&&hash(cards)!==original)commit()}
 return observe
}
export function remember(cwd,jobs,records){return journalFor(cwd)(jobs,records)}
export function retire(cwd,id){
 const result=memoryPolicy(231,typeof id==='string'&&id.length<=64?id.toWellFormed():'')
 const {cards,commit}=context(cwd)
 cards[id]={at:Date.now(),samples:[],blocked:true}
 commit()
 return result
}
export function first(cwd,task){
 need(task&&typeof task==='object'&&Object.keys(task).every(k=>['goal','input'].includes(k))&&typeof task.goal==='string'&&task.goal.trim()&&task.goal.length<=4096,'Supply a short goal and optional exact input')
 const input=Object.hasOwn(task,'input')?task.input:{}
 const {view}=context(cwd,{first:true,keys:ruleNames(input)})
 const {retrieved,remaining,state,limit}=view
 const selected=Object.fromEntries(retrieved.map(c=>[c.id,input[c.id]]))
 const local=retrieved.length?resolveWork({input:selected}).answer:{}
 return {retrieved,local,remaining,reading:related(task.goal),state,limit}
}
