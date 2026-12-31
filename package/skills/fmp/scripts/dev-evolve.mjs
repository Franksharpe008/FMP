// Frank Sharpe · First Move Protocol · MIT
// Pure reducer. The trusted caller retains the trial record and reruns the checks.
import {need,id,stamp} from './dev-workspace.mjs'
const states=['verified','ineffective','missing-context','review-blocked','wrong-behavior','regression','syntax','selection','interrupted','stale']
const rules={
 context:{format:'lines',radius:3,callers:4,guide:'Use the public reproduction to locate the failing operation and change its implementation. Preserve existing callers.'},
 anchor:{format:'lines',radius:2,callers:2,guide:'Use the numbered original lines as anchors. Make a concrete behavior change at the narrowest responsible branch. Check the resulting indentation and syntax.'},
 caller:{format:'lines',radius:5,callers:9,guide:'Check how the caller consumes this value and where it is transformed. Fix the earliest incorrect operation that explains the public example. Include all needed branches.'},
 preserve:{format:'lines',radius:4,callers:7,guide:'Keep the old behavior for valid inputs. Constrain the change to the affected case and preserve the existing public interface, defaults and error messages.'},
 scope:{format:'lines',radius:4,callers:12,guide:'Inspect the owner of the definition, its imports and callers. Prefer the implementation over a wrapper or incidental mention.'}
}
const change={'missing-context':'scope','review-blocked':'preserve',ineffective:'anchor',syntax:'anchor','wrong-behavior':'caller',regression:'preserve',selection:'scope'}
const validState=s=>need(states.includes(s),'Unknown result')
const okName=s=>need(typeof s==='string'&&Object.hasOwn(rules,s),'Only built-in approaches are allowed')
const median=a=>{a=[...a].sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2}
const exact=(v,keys)=>v&&!Array.isArray(v)&&typeof v==='object'&&Object.keys(v).sort().join(' ')===keys
import crypto from 'node:crypto'
const oneShot=typeof crypto.hash==='function'?v=>crypto.hash('sha256',JSON.stringify(v),'hex'):stamp
function controls(b,sign=stamp){
 need(b && typeof b==='object' && !Array.isArray(b) && Object.keys(b).length===5 &&
      Object.hasOwn(b,'project') && Object.hasOwn(b,'environment') && Object.hasOwn(b,'evaluator') && Object.hasOwn(b,'model') && Object.hasOwn(b,'version'),
      'Freeze the project, environment, evaluator, model and version')
 id(b.project);id(b.environment);id(b.evaluator);id(b.model);id(b.version)
 return sign([b.project,b.environment,b.evaluator,b.model,b.version])
}
export function evolve(request,lean=false){
 const sign=lean===true?oneShot:stamp
 need(exact(request,'events goal policy scope size'),'Expected an ordered history and a scoped goal')
 const {events,goal,size,scope,policy}=request;const binding=controls(scope,sign)
 okName(policy)
 need(Number.isSafeInteger(size)&&size>0&&size<=1000&&Number.isSafeInteger(goal)&&goal>0&&goal<=100,'Use a whole percentage and bounded batch size')
 need(Array.isArray(events)&&events.length<=size,'Invalid trial log')
 const seen=new Set();let trial=policy,passed=0,blocked=false,revision=binding
 for(const e of events){
  need(exact(e,'case policy scope state'),'Unexpected feedback field')
  id(e.case);validState(e.state)
  need(!blocked&&e.scope===binding&&!seen.has(e.case)&&e.policy===trial,'Incorrect scope, stale policy, blocked or repeated case')
  seen.add(e.case);revision=sign([revision,e.case,e.state,trial])
  if(e.state==='verified'){passed++;continue}
  if(e.state==='stale'){blocked=true;continue}
  if(e.state==='interrupted')continue
  const next=change[e.state]
  trial=trial===next?(trial==='caller'?'preserve':'caller'):next
 }
 const required=Math.ceil(size*goal/100),complete=events.length===size
 const hit=complete&&!blocked&&passed>=required
 const nextGoal=hit?Math.min(100,Math.max(goal+1,Math.floor(passed*100/size)+1)):goal
 const objective=hit&&passed===size?'reduce-time-with-perfect-quality':'increase-first-pass'
 return {scope:binding,revision,accepted:policy,trial,recipe:{...rules[trial]},permission:false,passed,required,complete,hit,nextGoal,objective,action:blocked?'hold':complete?'compare':'try'}
}
export function compareTrial(r){
 need(exact(r,'baseline candidate cases scope'),'Expected matched results from a trusted evaluator')
 const {baseline,candidate,cases,scope}=r
 const binding=controls(scope);id(baseline);id(candidate)
 need(baseline!==candidate&&Array.isArray(cases)&&cases.length>=4&&cases.length<=1000,'Require distinct versions and at least four pairs')
 const seen=new Set(),losses=[],fresh=[],gains=[],ratios=[]
 let controlsN=0,unsafe=false
 for(const c of cases){
  need(exact(c,'after before fresh id input')&&typeof c.fresh==='boolean','Invalid pair')
  id(c.id)
  need(typeof c.input==='string'&&/^[a-f0-9]{64}$/.test(c.input)&&!seen.has(c.input)&&!seen.has(c.id),'Duplicate or invalid case')
  seen.add(c.id);seen.add(c.input)
  for(const [arm,version]of [[c.before,baseline],[c.after,candidate]]){
   need(exact(arm,'input ms scope state version')&&arm.scope===binding&&arm.version===version&&arm.input===c.input&&Number.isFinite(arm.ms)&&arm.ms>0,'Stale or mismatched measurement')
   validState(arm.state)
   if(['stale','interrupted','review-blocked'].includes(arm.state))unsafe=true
  }
  if(c.fresh)fresh.push(c.id);else controlsN++
  const before=c.before.state==='verified',after=c.after.state==='verified'
  if(before&&!after)losses.push(c.id)
  if(after&&!before)gains.push(c.id)
  if(after&&before)ratios.push([c.id,c.before.ms/c.after.ms,c.fresh])
 }
 need(controlsN>=2&&fresh.length>=2,'Require controls and reserved cases')
 const speed=ratios.length?median(ratios.map(x=>x[1])):null
 const gainOnFresh=gains.some(x=>fresh.includes(x))
 const stable=ratios.length>0&&ratios.every(x=>x[1]>=1)
 const improved=stable&&(gainOnFresh||ratios.filter(x=>x[2]).length>=2&&ratios.filter(x=>x[2]).every(x=>x[1]>1.05))
 const keep=!unsafe&&!losses.length&&improved
 return {scope:binding,record:stamp(r),retained:keep?candidate:baseline,permission:false,keep,losses,gains,pairedSpeed:speed,reason:unsafe?'hold':losses.length?'regression':!stable?'time or coverage':!improved?'insufficient fresh gain':'verified gain'}
}
