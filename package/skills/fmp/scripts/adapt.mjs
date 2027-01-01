// First Motion Protocol · Frank Sharpe · MIT
// Supply only bounded text to the local reader. Never open paths from a task.
import {assess} from './engine.mjs'
import {memoryPolicy,need} from './memory-port.mjs'
const text=(v,n=64)=>typeof v==='string'&&v.length<=n?v.toWellFormed():''
export function adapt(job){
  need(job&&typeof job==='object'&&!Array.isArray(job)&&Object.keys(job).every(k=>['language','source','candidate','evidence'].includes(k)),'Unexpected task fields.')
  const measured=Object.hasOwn(job,'evidence'),t=measured?job.evidence:null
  const review=memoryPolicy(580,{measured,language:text(job.language,40),source:text(job.source,65536),
    candidate:Object.hasOwn(job,'candidate')?text(job.candidate,65536):null,
    sourceId:text(t?.sourceId),candidateId:text(t?.candidateId),runtime:text(t?.language)},measured?1048576:4096)
  if(!measured)return review
  const {repeat,failure,trial}=memoryPolicy(673,t.fresh&&Array.isArray(t.cases)?t.cases.length:0)
  need([...t.cases,t.fresh].every(c=>Array.isArray(c.runs)&&c.runs.length>=repeat&&c.runs.every(r=>Number.isFinite(r.beforeMs)&&r.beforeMs>0&&Number.isFinite(r.afterMs)&&r.afterMs>0)),failure)
  const verdict=assess({...trial,cases:t.cases,fresh:t.fresh})
  return memoryPolicy(74,{...review,verdict})
}
