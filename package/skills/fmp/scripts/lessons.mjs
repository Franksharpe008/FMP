// Scope and storage are supplied by the host. Never persist task text or user files.
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {digest,profile,stableJSON} from './engine.mjs'
import {memoryDirectory,readPrivate,resume} from './continuity.mjs'
import {resolveWork} from './resolve.mjs'
import {memoryPolicy} from './memory-port.mjs'
import {rules,related} from './retrieval.mjs'
import {isDeepStrictEqual as same} from 'node:util'
const need=(v,m)=>{if(!v)throw Error(m)}
const fields=Object.keys(rules)
const catalogue=fields.map(id=>({id,check:rules[id]}))
const plan=(cards,keys=[],events=[],now=Date.now())=>memoryPolicy(110,{cards,keys,events,now,rules:catalogue})
const hash=x=>digest(stableJSON(x))
// The validated price schema uses arrays of primitives. This fixed order
// serializes the same keys as stableJSON without walking every scalar twice.
function fieldDigest(id,x){
 if(id!=='prices')return hash(x)
 return digest(JSON.stringify({new:x.new,old:x.old,protected:x.protected,region:x.region,rows:x.rows}))
}
function context(cwd,keys){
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
 const view=keys||old?plan(cards,keys):null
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
  const keys=[...new Set(jobs.flatMap(j=>Object.keys(j.request.work?.input??{})))]
  const now=Date.now(),events=[]
  for(const {request,value} of records){
   if(!value.result.checked)continue
   for(const [id,input] of Object.entries(request.work.input)){
    events.push({id,sample:fieldDigest(id,input),repaired:value.result.checked.repaired.includes(id),at:Date.now()})
   }
  }
  const {retrieved,probed,learned,staged,probes}=plan(cards,keys,events,now)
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
 need(fields.includes(id),'Unknown rule')
 const {cards,commit}=context(cwd)
 cards[id]={at:Date.now(),samples:[],blocked:true}
 commit()
 return {retired:id,limit:'The learned shortcut is retired. Explicit local verification still works.'}
}
export function first(cwd,task){
 need(task&&typeof task==='object'&&Object.keys(task).every(k=>['goal','input'].includes(k))&&typeof task.goal==='string'&&task.goal.trim()&&task.goal.length<=4096,'Supply a short goal and optional exact input')
 const input=Object.hasOwn(task,'input')?task.input:{}
 const keys=input&&typeof input==='object'&&!Array.isArray(input)?Object.keys(input):null
 const supported=keys&&keys.every(k=>fields.includes(k))
 const {view}=context(cwd,supported?keys:[])
 need(supported,'Use explicit supported rules')
 const {retrieved,remaining,state}=view
 const selected=Object.fromEntries(retrieved.map(c=>[c.id,input[c.id]]))
 const local=retrieved.length?resolveWork({input:selected}).answer:{}
 return {retrieved,local,remaining,reading:related(task.goal),
  state,
  limit:'Only supplied rule fields were checked. Source suggestions are advisory. Verify any surrounding goal separately.'}
}
