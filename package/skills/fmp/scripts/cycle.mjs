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

// A single process, independent read-only jobs. Nothing in this path may
// advance a project checkpoint. An unresolved row holds the overall result.
export function cycleBatch(jobs,cwd){
 need(Array.isArray(jobs)&&jobs.length>=1&&jobs.length<=128,'Supply 1–128 independent jobs')
 const ids=new Set()
 for(const job of jobs){
  need(job&&typeof job==='object'&&Object.keys(job).length===2&&Object.hasOwn(job,'id')&&Object.hasOwn(job,'request')&&
    typeof job.id==='string'&&/^[a-z0-9][a-z0-9._:-]{0,95}$/i.test(job.id)&&!ids.has(job.id),'Use unique short job IDs and one request per job')
  ids.add(job.id)
  need(!Object.hasOwn(job.request??{},'previous'),'A batch cannot save or resume a checkpoint')
 }
 const items=jobs.map(({id,request})=>({id,value:cycle(request,cwd,false)}))
 const review=items.filter(x=>x.value.state==='review').map(x=>x.id)
 return {state:review.length?'review':'checked',review,items}
}
