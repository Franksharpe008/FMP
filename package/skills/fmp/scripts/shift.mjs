// First Motion Protocol · Frank Sharpe · MIT
// Validate the data crossing the host boundary. Keep the independent
// exchange check for the embedded path, alongside Blood's record check.
import {isDeepStrictEqual as equal} from 'node:util'
import {exchange,verify} from './exchange.mjs'
import {planShift} from './engine.mjs'
import {memoryPolicy} from './memory-port.mjs'
import {shopCall} from './advisor.mjs'

function call(action,request){
  const text=JSON.stringify(request)
  if(!text||!equal(request,JSON.parse(text)))throw Error('Expected plain JSON shift facts')
  return shopCall(action,text)
}
export function schedule(task,limit=200000){
  const shape=(v,...keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
  const int=x=>Number.isSafeInteger(x)?x:null
  const list=(v,n,map=int)=>Array.isArray(v)&&v.length<=n?Array.from(v,map):null
  const closed=shape(task,'closed','jobs')&&shape(task.closed,'A','B','C')?Array.from('ABC',k=>list(task.closed[k],64)):null
  const jobs=closed&&list(task.jobs,16,r=>Array.isArray(r)&&r.length===5?{
    machines:typeof r[0]==='string'&&r[0].length<=3?r[0]:'',times:[int(r[1]),int(r[2]),int(r[3])],parents:list(r[4],15)
  }:null)
  const {records,slots}=memoryPolicy(139,{jobs,closed,limit:int(limit)})
  return planShift(records,slots,jobs.length,limit)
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
