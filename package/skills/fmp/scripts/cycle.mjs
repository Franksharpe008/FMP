// First Move Protocol · Frank Sharpe · MIT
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
 const result={},gaps=[],next=[]
 if(has('brief')){
  result.inspiration=inspire(brief)
  next.push(result.inspiration.scope==='preserve'?
   'Keep the existing direction. Check only the requested change and verify the protected details.':
   'Develop three directions and review what the audience can actually see.')
 }
 if(has('concepts')){
  result.originality=originality(concepts)
  if(result.originality.rows.some(r=>r.status==='revise'))gaps.push('Revise overlapping concepts and compare again.')
  if(result.originality.rows.some(r=>r.status==='review'))gaps.push('Resolve the open comparison or brief requirements before accepting a direction.')
  next.push('Check the finished work against the brief with a human reviewer.')
 }
 if(has('batch')){
  result.batch=reconcile(batch)
  if(result.batch.state!=='clean')gaps.push('Resolve the batch findings and recheck the actual returns.')
 }
 if(has('work')){
  result.checked=resolveWork(work)
  next.push(result.checked.repaired.length?'Replay the missed rule on a fresh input and a passing control.':'Look for a boundary case that could disprove the rule.')
 }
 if(has('adaptation')){
  result.adaptation=adapt(adaptation)
  if(!result.adaptation.eligible)gaps.push(result.adaptation.next)
  else next.push(result.adaptation.next)
 }
 if(has('trials')){
  result.iterations=improve(trials)
  const t=result.iterations
  if(!t.rounds.at(-1).keep)gaps.push(t.next)
  else {
   result.trialCoverage=gainsForTrial(trials.at(-1))
   if(!result.trialCoverage.allObservedGained)gaps.push(result.trialCoverage.next)
   else next.push(t.timeRatio>=10?'Review the measured gain with the user before pursuing another target.':t.next)
  }
 }
 if(has('gains')){
  result.gains=gains(request.gains)
  if(!result.gains.allObservedGained)gaps.push(result.gains.next)
  else next.push(result.gains.next)
 }
 const state=gaps.length?'review':'checked'
 if(!gaps.length&&!next.length)next.push('Check the next delivery against its current reference before reusing this result.')
 const action=gaps[0]||next.at(-1)
 let saved=null
 if(commit){
  const repaired=result.checked?.repaired||[]
  const summary={goal,state:'paused',last:'Cycle '+state+'. Checked '+Object.keys(result).join(', ')+'. Repaired fields '+(repaired.join(', ')||'none')+'. Open checks '+gaps.length+'.',next:action,
  constraints:'Keep passing controls. Recheck new work before promoting a method. Respect the project, person and model scope.'}
  saved=saveCheckpoint(cwd,'work',{previous:request.previous,data:summary})
 }
 return {state,result,gaps,followUp:next,next:action,saved,limit:'Checks cover supplied data. No source edits or independent creative rating. A checkpoint records a next step, not an adopted method.'}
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
