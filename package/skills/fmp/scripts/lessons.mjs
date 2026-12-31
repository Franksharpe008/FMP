// Scope and storage are supplied by the host. Never persist task text or user files.
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {digest,profile,stableJSON} from './engine.mjs'
import {memoryDirectory,readPrivate,resume} from './continuity.mjs'
import {resolveWork} from './resolve.mjs'
import {rules,related} from './retrieval.mjs'
import {isDeepStrictEqual as same} from 'node:util'
const need=(v,m)=>{if(!v)throw Error(m)}
const fields=Object.keys(rules)
const ttl=7*86400000
const hash=x=>digest(stableJSON(x))
// The validated price schema uses arrays of primitives. This fixed order
// serializes the same keys as stableJSON without walking every scalar twice.
function fieldDigest(id,x){
 if(id!=='prices')return hash(x)
 return digest(JSON.stringify({new:x.new,old:x.old,protected:x.protected,region:x.region,rows:x.rows}))
}
function context(cwd){
 const {project,person,work}=resume(cwd)
 const model=process.env.FMP_PROFILE,environment=process.env.FMP_ENVIRONMENT
 need(process.env.FMP_PERSON&&model&&environment,'Set explicit person, model and environment aliases')
 const scope=hash(['live-1',project,profile(model),profile(environment),person?.revision??null,work?.data?.goal??null,work?.data?.constraints??null])
 const file=path.join(memoryDirectory(),'live-'+scope+'.json')
 const old=readPrivate(file)
 if(old){
  const {checksum,...body}=old
  need(checksum===hash(body)&&body.scope===scope&&typeof body.version==='string'&&body.cards&&
    Object.entries(body.cards).every(([k,c])=>fields.includes(k)&&Number.isSafeInteger(c.at)&&c.at>=0&&
      c.at<=Date.now()&&typeof c.blocked==='boolean'&&Array.isArray(c.samples)&&c.samples.length<=8&&
      c.samples.every(s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s))),'Invalid lesson record')
 }
 const cards=old?.cards??{}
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
 return {cards,commit}
}
function active(cards,k){return cards[k]&&!cards[k].blocked&&Date.now()-cards[k].at<=ttl}
function retrieve(cards,keys){
 return fields.filter(k=>keys.has(k)&&active(cards,k)).map(id=>({id,check:rules[id],distinctExamples:cards[id].samples.length}))
}
// Probe small counterexamples with known independent answers. Never learn a
// free-form instruction from a model reply, including a self-reported success.
function probe(id,n){
 const v=String(n),b='0'+v
 const tests={
  files:[{names:[v+'.csv.old',b+'.CSV',v+'.cSv'],extension:'csv'},[b+'.CSV',v+'.cSv']],
  stale:[{rows:[['1',b,'v'],['2',v,'v'],['3',v,'V']],run:v,version:'v'},['1','3']],
  prices:[{rows:[[b,'A',n],[v,'A',n],['q','B',n]],old:n,new:n+1,protected:[b],region:'A'},[n,n+1,n]],
  frames:[{first:n,last:n+10,step:3},4]
 }
 const [input,expected]=tests[id]
 return same(resolveWork({input:{[id]:input}}).answer[id],expected)
}
// In a bounded host transaction, stage evidence and persist at the final audit.
export function journalFor(cwd,deferred=false){
 const {cards,commit}=context(cwd)
 const original=hash(cards)
 const observe=(jobs,records)=>{
  const keys=new Set(jobs.flatMap(j=>Object.keys(j.request.work?.input??{})))
  const retrieved=retrieve(cards,keys),probed=[],changed=new Set()
  const staged=structuredClone(cards)
  for(const {request,value} of records){
   if(!value.result.checked)continue
   for(const id of Object.keys(request.work.input)){
    const sample=fieldDigest(id,request.work.input[id])
    if(!probed.includes(id)){
     need(probe(id,1+Number.parseInt(sample.slice(0,6),16)),'Independent check failed')
     probed.push(id)
    }
    if(staged[id]?.blocked||!value.result.checked.repaired.includes(id))continue
    const row=active(staged,id)?staged[id]:{samples:[],blocked:false}
    if(row.samples.includes(sample))continue
    row.samples=[...row.samples.slice(-7),sample];row.at=Date.now();staged[id]=row;changed.add(id)
   }
  }
  const out={retrieved,probed,learned:[...changed]}
  if(changed.size){Object.assign(cards,staged);if(!deferred)commit()}
  return out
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
 const {cards}=context(cwd)
 const input=Object.hasOwn(task,'input')?task.input:{}
 need(input&&typeof input==='object'&&!Array.isArray(input)&&Object.keys(input).every(k=>fields.includes(k)),'Use explicit supported rules')
 const retrieved=retrieve(cards,new Set(Object.keys(input)))
 const selected=Object.fromEntries(retrieved.map(c=>[c.id,input[c.id]]))
 const local=retrieved.length?resolveWork({input:selected}).answer:{}
 const remaining=Object.keys(input).filter(k=>!Object.hasOwn(local,k))
 return {retrieved,local,remaining,reading:related(task.goal),
  state:remaining.length||!retrieved.length?'review':'checked',
  limit:'Only supplied rule fields were checked. Source suggestions are advisory. Verify any surrounding goal separately.'}
}
