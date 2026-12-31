// Frank Sharpe · bounded scheduling adapter for First Move Protocol · MIT
// Pure calculation only. A verified plan never authorizes dispatch.
import {checkShift,stableJSON,digest} from './engine.mjs'
import {isDeepStrictEqual as equal} from 'node:util'
import {exchange, verify} from './exchange.mjs'
import {validateQueue} from './ready.mjs'
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg)}
const integer=x=>Number.isSafeInteger(x)&&x>=0&&x<=64
const exact=(o,fields)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&equal(Object.keys(o).sort(),[...fields].sort())
export function schedule(task,limit=200000){
 requireThat(exact(task,['closed','jobs'])&&exact(task.closed,['A','B','C']),'Use a three-machine task')
 const {closed,jobs}=task
 requireThat(Array.isArray(jobs)&&jobs.length>0&&jobs.length<=16&&Number.isInteger(limit)&&limit>0&&limit<=500000,'Review job count and search budget')
 const busy={}
 for(const r of 'ABC'){
  requireThat(Array.isArray(closed[r])&&closed[r].length<=64&&closed[r].every(t=>integer(t)&&t<64),'Invalid closure time')
  busy[r]=closed[r].reduce((mask,t)=>mask|(1n<<BigInt(t)),0n)
 }
 const queue=jobs.map((j,i)=>{
  requireThat(Array.isArray(j)&&j.length===5,'Review job fields')
  const [rs,lo,end,d,prior]=j
  requireThat(typeof rs==='string'&&/^[ABC]{1,3}$/.test(rs)&&new Set(rs).size===rs.length,'Invalid machine list')
  requireThat([lo,end,d].every(integer)&&d>0&&lo<end&&Array.isArray(prior)&&prior.length<=i&&prior.every(k=>integer(k)&&k<i),'Check bounds or dependency order')
  return {id:String(i),state:'open',requires:prior.map(String)}
 })
 validateQueue(queue)
 const starts=[],ends=[]
 let steps=0
 function search(i){
  requireThat(++steps<=limit,'Search incomplete. Hold for review.')
  if(i===jobs.length)return starts.slice()
  const [rs,lo,end,d,prior]=jobs[i]
  const mask=(1n<<BigInt(d))-1n
  const taken=[...rs].reduce((m,r)=>m|busy[r],0n)
  for(let t=Math.max(lo,...prior.map(k=>ends[k]));t+d<=end;t++){
   const span=mask<<BigInt(t)
   if(taken&span)continue
   for(const r of rs)busy[r]|=span
   starts[i]=t;ends[i]=t+d
   const next=search(i+1)
   if(next)return next
   for(const r of rs)busy[r]^=span
  }
 }
 return search(0)??'HOLD'
}

// Compute the priority schedule from current inputs. Verify the proposed and final
// vectors via the real exchange contract. A hold is never released as a plan.
export function shift(input){
 requireThat(exact(input,['id','protocol','revision','task','proposal'])&&input.protocol==='fmp/shift/1','Expected a current fmp/shift/1 job')
 const {task,proposal,id,revision}=input
 for(const tag of [id,revision])requireThat(typeof tag==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/.test(tag),'Use an explicit job and revision')
 const answer=schedule(task)
 requireThat(proposal===null||proposal==='HOLD'||Array.isArray(proposal)&&proposal.length===task.jobs.length&&proposal.every(integer),'Expected a complete vector, HOLD, or explicit null')
 if(answer!=='HOLD')requireThat(checkShift(task,answer),'Independent Blood check failed. Hold for review.')
 const requestDigest=digest(stableJSON(input))
 const row=value=>({id,run:requestDigest,value:JSON.stringify(value)})
 function compare(value){
  const request={protocol:'fmp/1',id,revision,task:{goal:'Verify the plan for this exact shift',batch:{
   expected:[{...row(answer),keep:true}],returned:value===null?[]:[row(value)]}}}
  const receipt=exchange(request)
  return verify({request,receipt}).action
 }
 const first=compare(proposal)
 const matched=first==='accept_check'
 requireThat(matched===equal(proposal,answer),'Conflicting proposal evidence')
 if(!matched)requireThat(compare(answer)==='accept_check','Repair did not verify')
 const state=answer==='HOLD'?'hold':'verified-plan'
 return {protocol:input.protocol,id,revision,requestDigest,state,answer,source:proposal===null?'software-plan':matched?'unchanged':'software-repair',
  first,blood:state==='hold'?'no-plan':'constraints-checked',permission:false}
}
export function verifyShift(input){
 requireThat(exact(input,['request','receipt']),'Provide the current request and prior receipt')
 const receipt=shift(input.request)
 requireThat(equal(receipt,input.receipt),'Receipt changed or stale. Confirm the current request.')
 return {matched:true,state:receipt.state,answer:receipt.answer,permission:false}
}
