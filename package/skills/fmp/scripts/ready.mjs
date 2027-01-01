// FMP · Frank Sharpe · MIT. Keep the in-memory host boundary lossless.
import {advise} from './advisor.mjs'
export function wireQueue(queue){
  if(!Array.isArray(queue)||!queue.length||queue.length>256)throw Error('Supply 1–256 jobs')
  return Array.from(queue,job=>{
    if(!job||typeof job!=='object'||Object.keys(job).some(k=>!['id','state','requires','resource'].includes(k)))throw Error('Invalid job fields')
    const {id,state,requires,resource}=job
    if(typeof id!=='string'||typeof state!=='string'||!Array.isArray(requires)||requires.length>256||
       !Array.from(requires).every(d=>typeof d==='string')||(resource!==undefined&&typeof resource!=='string'))throw Error('Invalid job data')
    return {id,state,requires:Array.from(requires),resource}
  })
}
export function checkQueue(queue){
  const plan=advise(5,JSON.stringify(wireQueue(queue)),32768)
  if(plan.verified!==true)throw Error('Independent queue check failed')
  return plan
}
export function validateQueue(queue){checkQueue(queue)}
export function ready(queue){return checkQueue(queue).batch}
export function verifyBatch(queue,batch){
  const plan=checkQueue(queue)
  return Array.isArray(batch)&&batch.length===plan.batch.length&&plan.batch.every((id,i)=>id===batch[i])
}
