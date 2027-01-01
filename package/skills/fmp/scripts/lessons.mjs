// Scope and storage are supplied by the host. Never persist task text or user files.
import {digest} from './engine.mjs'
import {label} from './intent.mjs'
import {hash,intact,openRecord} from './history.mjs'
import {resume} from './continuity.mjs'
import {resolveWork,ruleNames} from './resolve.mjs'
import {memoryPolicy,need} from './memory-port.mjs'
import {related} from './retrieval.mjs'
import {isDeepStrictEqual as same} from 'node:util'
// The validated price schema uses arrays of primitives. This fixed order
// serializes the same keys as stableJSON without walking every scalar twice.
function fieldDigest(id,x){
 if(id!=='prices')return hash(x)
 return digest(JSON.stringify({new:x.new,old:x.old,protected:x.protected,region:x.region,rows:x.rows}))
}
function context(cwd,first){
 const {project,person,work}=resume(cwd)
 const model=process.env.FMP_PROFILE,environment=process.env.FMP_ENVIRONMENT
 memoryPolicy(506,{present:!!(process.env.FMP_PERSON&&model&&environment),model:label(model),environment:label(environment)})
 const scope=hash(['live-1',project,model,environment,person?.revision??null,work?.data?.goal??null,work?.data?.constraints??null])
 const {prior:old,save}=openRecord('live',scope)
 if(old)need(intact(old)&&old.scope===scope&&typeof old.version==='string'&&old.cards,'Invalid lesson record')
 const cards=old?.cards??{}
 const view=first||old?memoryPolicy(230,{cards,now:Date.now(),...first}):null
 const commit=()=>save(version=>({scope,version,cards}))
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
 const {result,changes}=memoryPolicy(507,typeof id==='string'&&id.length<=64?id.toWellFormed():'')
 const {cards,commit}=context(cwd)
 cards[id]={at:Date.now(),...changes}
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
