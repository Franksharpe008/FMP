// Frank Sharpe · MIT · Independent, read-only, bounded workspaces.
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {cycle,batchOrder} from './cycle.mjs'
import {liveAction} from './engine.mjs'
const need=(ok,m)=>{if(!ok)throw Error(m)}
const max=2*1024*1024
function parse(wire){
 need(typeof wire==='string'&&Buffer.byteLength(wire)<=max,'Invalid request size')
 const data=JSON.parse(wire)
 need(data&&typeof data==='object'&&!Array.isArray(data)&&Object.keys(data).every(k=>['revision','jobs','audit','patch'].includes(k)),'Unexpected fields')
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
  const staged=delta?new Map(cache):new Map(),items=[],review=[],records=[]
  let reused=0,size=0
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
    entry=previous;reused++
   }else{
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
  let resident=0
  for(const [id,v] of staged){
   resident+=v.encoded.length+v.key.length
   if(v.open)review.push(id)
  }
  need(resident<=16*1024*1024,'Workspace exceeds the memory limit')
  const computed=jobs.length-reused
  const report={revision:randomUUID(),computed,reused:staged.size-computed,audited:full,delta}
  if(journal)report.learning=journal(jobs,records)
  const state=review.length?'review':'checked'
  const result=JSON.stringify(report).slice(0,-1)+',"batch":{"state":"'+state+'","review":'+JSON.stringify(review)+',"items":['+items.join(',')+']}}'
  cache=staged;current=report.revision;age=full?0:age+1
  return result
 }
}

export async function streamLive(options){
  return streamJSON(createLive(options))
}
export async function streamJSON(handle){
 const send=async s=>{if(!process.stdout.write(s+'\n'))await once(process.stdout,'drain')}
 const decode=new TextDecoder('utf-8',{fatal:true})
 let parts=[],length=0
 for await(const chunk of process.stdin){
  let start=0
  while(start<chunk.length){
   const end=chunk.indexOf(10,start)
   const part=chunk.subarray(start,end===-1?chunk.length:end)
   length+=part.length
   need(length<=max,'Input exceeds 2 MiB on one line')
   parts.push(part)
   if(end===-1)break
   const raw=decode.decode(Buffer.concat(parts))
   parts=[];length=0;start=end+1
   try{const result=handle(raw);await send(typeof result==='string'?result:await result)}
   catch{await send(JSON.stringify({state:'rejected',committed:false,reason:'Check the revision, jobs and local evidence. No answer was issued.'}))}
  }
 }
 need(!length,'Terminate each request with a newline')
}
