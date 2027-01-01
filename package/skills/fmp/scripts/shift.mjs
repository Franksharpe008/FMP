// First Motion Protocol · Frank Sharpe · MIT
// Validate the data crossing the host boundary. Keep the independent
// exchange check for the embedded path, alongside Blood's record check.
import {isDeepStrictEqual as equal} from 'node:util'
import {exchange,verify} from './exchange.mjs'
import {planShift,shiftWire} from './engine.mjs'
import {advise,shopCall} from './advisor.mjs'

function call(action,request){
  const text=JSON.stringify(request)
  if(!text||!equal(request,JSON.parse(text)))throw Error('Expected plain JSON shift facts')
  return shopCall(action,text)
}
export function schedule(task,limit=200000){
  const text=shiftWire({task,limit})
  if(!text)throw Error('Invalid task, resources, times or dependencies')
  const {records,slots,error}=advise(341,text)
  if(error)throw Error(error)
  return planShift(records,slots,records.length/5,limit)
}
export function shift(input){
  const result=call(7,input)
  const [current,repair]=advise(714,JSON.stringify({...result,proposal:input.proposal}))
  const compare=request=>verify({request,receipt:exchange(request)}).action
  if(result.first!==compare(current)||result.first!=='accept_check'&&compare(repair)!=='accept_check')
    throw Error('Conflicting shift evidence')
  return result
}
export function verifyShift(input){
  const check=call(8,input)
  if(!equal(shift(input.request),input.receipt))throw Error('Receipt changed or stale')
  return check
}
