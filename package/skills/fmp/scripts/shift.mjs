// First Motion Protocol · Frank Sharpe · MIT
// Validate the data crossing the host boundary. Keep the independent
// exchange check for the embedded path, alongside Blood's record check.
import {isDeepStrictEqual as equal} from 'node:util'
import {exchange,verify} from './exchange.mjs'
import {planShift} from './engine.mjs'
import {shopCall} from './advisor.mjs'

function call(action,request){
  const text=JSON.stringify(request)
  if(!text||!equal(request,JSON.parse(text)))throw Error('Expected plain JSON shift facts')
  return shopCall(action,text)
}
export function schedule(task,limit=200000){
  // In-memory callers already have arrays. Preserve the typed fast path.
  const invalid=()=>{throw Error('Invalid task, resources, times or dependencies')}
  const exact=(obj,n)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===n
  const int=n=>Number.isInteger(n)&&n>=0&&n<=64
  if(!exact(task,2)||!Object.hasOwn(task,'jobs')||!Object.hasOwn(task,'closed')||!exact(task.closed,3)||!Array.isArray(task.jobs)||task.jobs.length<1||task.jobs.length>16||
      !Number.isInteger(limit)||limit<1||limit>500000)invalid()
  const records=[],slots=[]
  for(let machine=0;machine<3;machine++){
    if(!Object.hasOwn(task.closed,'ABC'[machine]))invalid()
    const times=task.closed['ABC'[machine]]
    if(!Array.isArray(times)||times.length>64)invalid()
    for(const time of times){if(!int(time))invalid();slots.push(machine,time)}
  }
  for(const job of task.jobs){
    if(!Array.isArray(job)||job.length!==5)invalid()
    const [labels,lo,end,length,deps]=job
    if(typeof labels!=='string'||labels.length<1||labels.length>3||!int(lo)||!int(end)||!int(length)||!Array.isArray(deps)||deps.length>15)invalid()
    let machines=0,parents=0
    for(const c of labels){
      const n=c.charCodeAt(0)-65
      if(n<0||n>2||(machines&(1<<n)))invalid()
      machines|=1<<n
    }
    for(const n of deps){if(!int(n)||n>=16||(parents&(1<<n)))invalid();parents|=1<<n}
    records.push(machines,lo,end,length,parents)
  }
  return planShift(records,slots,task.jobs.length,limit)
}
export function shift(input){
  const result=call(7,input)
  const {answer,id,revision,requestDigest,first}=result
  const row=value=>({id,run:requestDigest,value:JSON.stringify(value)})
  function compare(value){
    const request={protocol:'fmp/1',id,revision,task:{goal:'Verify the plan for this exact shift',batch:{
      expected:[{...row(answer),keep:true}],returned:value===null?[]:[row(value)]}}}
    return verify({request,receipt:exchange(request)}).action
  }
  if(first!==compare(input.proposal)||first!=='accept_check'&&compare(answer)!=='accept_check')
    throw Error('Conflicting shift evidence')
  return result
}
export function verifyShift(input){
  const check=call(8,input)
  if(!equal(shift(input.request),input.receipt))throw Error('Receipt changed or stale')
  return check
}
