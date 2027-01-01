// First Motion Protocol · Frank Sharpe · MIT
import {advise} from './advisor.mjs'
import {inspire,originality} from './creative.mjs'
import {resolveWork} from './resolve.mjs'
import {reconcile} from './reconcile.mjs'
import {improve} from './improve.mjs'
import {gains,gainsForTrial} from './gains.mjs'
import {saveCheckpoint} from './continuity.mjs'
import {adapt} from './adapt.mjs'
const need=(b,m)=>{if(!b)throw Error(m)}
const taskKeys=['brief','concepts','work','batch','trials','adaptation','gains']
const keys=['goal',...taskKeys,'previous']
export function cycle(request,cwd,commit=false){
 need(request&&typeof request==='object'&&!Array.isArray(request)&&Object.keys(request).every(k=>keys.includes(k)),'Unknown cycle field')
 const {goal,brief,concepts,work,batch,trials,adaptation}=request
 need(typeof goal==='string'&&goal.trim()&&goal.length<=360,'Supply a short goal.')
 need(taskKeys.some(k=>Object.hasOwn(request,k)),'Supply at least one task.')
 const has=k=>Object.hasOwn(request,k)
 if(has('brief'))need(typeof brief==='string'&&brief.trim()&&brief.length<=4096,'Invalid creative brief')
 const result={}
 if(has('brief'))result.inspiration=inspire(brief)
 if(has('concepts'))result.originality=originality(concepts)
 if(has('batch'))result.batch=reconcile(batch)
 if(has('work'))result.checked=resolveWork(work)
 if(has('adaptation'))result.adaptation=adapt(adaptation)
 if(has('trials')){
  result.iterations=improve(trials)
  if(result.iterations.rounds.at(-1).keep)result.trialCoverage=gainsForTrial(trials.at(-1))
 }
 if(has('gains'))result.gains=gains(request.gains)
 const {inspiration,originality:comparison,adaptation:a,iterations:t}=result
 const measured=x=>x&&{ok:x.allObservedGained,next:x.next}
 const report=advise(100,JSON.stringify({inspiration:inspiration?.scope,originality:comparison?.rows.map(r=>r.status),
  batch:result.batch?.state,repaired:result.checked?.repaired,adaptation:a&&{ok:a.eligible,next:a.next},
  trials:t&&{keep:t.rounds.at(-1).keep,next:t.next,tenfold:t.timeRatio>=10},
  coverage:measured(result.trialCoverage),gains:measured(result.gains)}))
 need(!report.error,report.error)
 const {state,gaps,followUp,next,last,constraints,limit}=report
 const saved=commit?saveCheckpoint(cwd,'work',{previous:request.previous,data:{goal,state:'paused',last,next,constraints}}):null
 return {state,result,gaps,followUp,next,saved,limit}
}

// Share read-only checks without sending task text to the batch planner.
export function batchOrder(jobs,cache,options={}){
 const facts={live:!!cache,...options}
 facts.ids=Array.isArray(jobs)&&jobs.length<=128?Array.from(jobs,(j,i)=>{
  const {id,request}=j??{}
  if(!j||typeof j!=='object'||Object.keys(j).length!==2||!Object.hasOwn(j,'id')||!Object.hasOwn(j,'request'))(facts.malformed??=[]).push(i)
  if(Object.hasOwn(request??{},'previous'))(facts.previous??=[]).push(i)
  if(!request||typeof request!=='object')(facts.nonobject??=[]).push(i)
  if(facts.patch&&!cache.has(id))facts.missing=true
  return typeof id==='string'&&id.length<=96?id.toWellFormed():''
 }):[]
 if(facts.patch&&facts.status===0)facts.inventory=[...cache.keys()]
 const plan=advise(123,JSON.stringify(facts))
 need(!plan.error,plan.error)
 return plan
}
export function cycleBatch(jobs,cwd){
 batchOrder(jobs)
 const items=jobs.map(({id,request})=>({id,value:cycle(request,cwd,false)}))
 const review=items.filter(x=>x.value.state==='review').map(x=>x.id)
 return {state:review.length?'review':'checked',review,items}
}
