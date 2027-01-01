// First Motion Protocol · Frank Sharpe · MIT
import {memoryPolicy,dict} from './memory-port.mjs'
import {inspire,originality} from './creative.mjs'
import {resolveWork} from './resolve.mjs'
import {reconcile} from './reconcile.mjs'
import {improve} from './improve.mjs'
import {gains,gainsForTrial} from './gains.mjs'
import {saveCheckpoint} from './continuity.mjs'
import {adapt} from './adapt.mjs'
const checks={__proto__:null,brief:inspire,concepts:originality,batch:reconcile,work:resolveWork,adaptation:adapt,trials:improve,gains}
const size=x=>typeof x==='string'&&x.trim()?x.length:0
export function cycle(request,cwd,commit=false){
 const keys=dict(request)?
  Object.getOwnPropertyNames(request).filter(k=>checks[k]||Object.prototype.propertyIsEnumerable.call(request,k)):['']
 const goal=request?.goal,result={}
 const steps=memoryPolicy(387,{keys,goal:size(goal),brief:size(request?.brief)})
 for(const {source,result:key} of steps){
  const value=request[source]
  result[key]=checks[source](value)
  if(source==='trials'&&result.iterations.rounds.at(-1).keep)result.trialCoverage=gainsForTrial(value.at(-1))
 }
 const {inspiration,originality:comparison,adaptation:a,iterations:t}=result
 const measured=x=>x&&{ok:x.allObservedGained,next:x.next}
 const report=memoryPolicy(100,{inspiration:inspiration?.scope,originality:comparison?.rows.map(r=>r.status),
  batch:result.batch?.state,repaired:result.checked?.repaired,adaptation:a&&{ok:a.eligible,next:a.next},
  trials:t&&{keep:t.rounds.at(-1).keep,next:t.next,tenfold:t.timeRatio>=10},
  coverage:measured(result.trialCoverage),gains:measured(result.gains)})
 const {state,gaps,followUp,next,last,constraints,limit}=report
 const saved=commit?saveCheckpoint(cwd,'work',{previous:request.previous,data:{goal,state:'paused',last,next,constraints}}):null
 return {state,result,gaps,followUp,next,saved,limit}
}

// Share read-only checks without sending task text to the batch planner.
export function batchOrder(jobs,cache,options={}){
 const facts={live:!!cache,...options}
 facts.ids=[]
 facts.rows=Array.isArray(jobs)&&jobs.length<=128?Array.from(jobs,j=>{
  const {id,request}=j??{}
  return {id:typeof id==='string'&&id.length<=96?id.toWellFormed():'',
   shape:!!j&&typeof j==='object'&&Object.keys(j).length===2&&Object.hasOwn(j,'id')&&Object.hasOwn(j,'request'),
   previous:Object.hasOwn(request??{},'previous'),object:!!request&&typeof request==='object',missing:!!facts.patch&&!cache.has(id)}
 }):[]
 if(facts.patch&&facts.status===0)facts.inventory=[...cache.keys()]
 return memoryPolicy(593,facts)
}
export function cycleBatch(jobs,cwd){
 batchOrder(jobs)
 const items=jobs.map(({id,request})=>({id,value:cycle(request,cwd,false)}))
 const review=items.filter(x=>x.value.state==='review').map(x=>x.id)
 return {state:review.length?'review':'checked',review,items}
}
