// Frank Sharpe · MIT · Independent, read-only, bounded workspaces.
import {randomUUID} from 'node:crypto'
import {readLines,sendLine} from './strict-record.mjs'
import {cycle,batchOrder} from './cycle.mjs'
import {memoryPolicy,need,dict} from './memory-port.mjs'
import {liveAction} from './engine.mjs'
const max=2*1024*1024
function parse(wire){
 need(typeof wire==='string'&&Buffer.byteLength(wire)<=max,'Invalid request size')
 const data=JSON.parse(wire)
 need(dict(data)&&Object.keys(data).every(k=>['revision','jobs','audit','patch'].includes(k)),'Unexpected fields')
 return data
}
// One closure per person, project, model and environment. No shared result cache.
// Require full snapshots so additions, edits, removals and reorderings are observable.
export function createLive({cwd=process.cwd(),journal=null}={}){
 let current=null,cache=new Map(),age=0
 return function accept(wire){
  const data=parse(wire)
  const {jobs:snapshot,patch,revision,audit=false}=data
  let jobs=patch??snapshot
  const {full,delta,order,bad,issue}=batchOrder(jobs,cache,{status:liveAction(true,audit===true,revision===current,age),
   first:current===null,patch:patch!==undefined,snapshot:snapshot!==undefined,
   revision:Object.hasOwn(data,'revision'),auditValid:typeof audit==='boolean'})
  const possibleOverflow=/[eE][+-]?\d{3}/.test(wire)
  if(order.length)jobs=Array.from(cache,([id,entry],i)=>patch[order[i]]??{id,request:JSON.parse(entry.key)})
  const staged=delta?new Map(cache):new Map(),items=[],records=[]
  let computed=0,size=0
  for(let i=0;i<jobs.length;i++){
   need(i!==bad,issue)
   const {id,request}=jobs[i]
   // Reject overflowing JSON exponents. They would otherwise serialize like null.
   const key=JSON.stringify(request)
   if(possibleOverflow&&key.includes('null')){
    JSON.stringify(request,(_,x)=>{need(typeof x!=='number'||Number.isFinite(x),'Invalid input number');return x})
   }
   const previous=cache.get(id),same=key===previous?.key
   let entry
   if(liveAction(same,full,true,age)===1){
    entry=previous
   }else{
    computed++
    const value=cycle(request,cwd)
    const encoded=JSON.stringify({id,value})
    if(same&&previous.encoded!==encoded){
     cache.clear()
     throw Error('Audit changed a saved result. Recheck the full workspace.')
    }
    entry={key,encoded,open:value.state==='review'}
    if(journal)records.push({request,value})
   }
   size+=entry.encoded.length
   need(size<=16*1024*1024,'Response exceeds workspace limit')
   staged.set(id,entry);items.push(entry.encoded)
  }
  const rows=Array.from(staged,([id,v])=>({id,open:v.open,units:v.key.length+v.encoded.length}))
  const {state,review,nextAge,...summary}=memoryPolicy(483,{rows,computed,full,delta,age})
  const report={revision:randomUUID(),...summary}
  if(journal)report.learning=journal(jobs,records)
  const result=JSON.stringify(report).slice(0,-1)+',"batch":{"state":"'+state+'","review":'+JSON.stringify(review)+',"items":['+items.join(',')+']}}'
  cache=staged;current=report.revision;age=nextAge
  return result
 }
}

export async function streamLive(options){
  return streamJSON(createLive(options))
}
export async function streamJSON(handle){
 const decode=new TextDecoder('utf-8',{fatal:true})
 return readLines(false,async bytes=>{
   const raw=decode.decode(bytes)
   try{await sendLine(await handle(raw))}
   catch{await sendLine(JSON.stringify({state:'rejected',committed:false,reason:'Check the revision, jobs and local evidence. No answer was issued.'}))}
 })
}
