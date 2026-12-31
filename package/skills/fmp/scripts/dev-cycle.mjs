// Frank Sharpe · FMP · MIT. Only host-verified records. No execution or write permission.
import {need,stamp} from './dev-workspace.mjs'
import {evolve,compareTrial} from './dev-evolve.mjs'
const shape=(a,k)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).sort().join(' ')===k
const ok=s=>s==='verified'
const strategies={
 'missing-context':['locate','Trace the named method, its enclosing type, inherited visitors and caller before proposing an edit. Request a newly scoped investigation if the needed source is absent.'],
 'review-blocked':['counterexample','Keep the prior result blocked. Reproduce the stated concern on a separate copy with a trusted check and require independent review. No automatic model retry or permission.'],
 'wrong-behavior':['trace','Trace the public example through the actual implementation. Contrast it with a passing neighbor. Check which branch really runs and change the first incorrect value or transformation.'],
 regression:['compatibility','Trace default behavior and the reported case side by side. Find where the option or distinction belongs. Retain the default and all other callers.'],
 ineffective:['concrete','Find a distinguishing input. Name the exact output difference and change a responsible executable statement, using a unique source anchor.'],
 syntax:['structure','Check the enclosing block boundaries and surrounding indentation. Use a complete statement from the current source as an exact unique anchor.'],
 selection:['owner','Trace the public entry point to its owner and find the companion configuration or data definition if necessary.']
}
const outcomes=new Set([...Object.keys(strategies),'verified','stale','interrupted'])
export function adapt(q,lean=false){
 need(shape(q,'history recoveries'),'Expected a scoped history and ordered recovery outcomes')
 const current=evolve(q.history,lean),rows=q.history.events
 need(Array.isArray(q.recoveries)&&q.recoveries.length<=rows.length,'Invalid recovery log')
 const misses=rows.filter(e=>Object.hasOwn(strategies,e.state))
 let recovered=0,blocked=current.action==='hold'||rows.some(e=>e.state==='interrupted')
 let revision=current.revision
 const counts={}
 for(const x of rows)if(Object.hasOwn(strategies,x.state))counts[x.state]=(counts[x.state]||0)+1
 for(const [i,r] of q.recoveries.entries()){
  const match=misses[i]
  need(!blocked&&current.complete&&match&&shape(r,'case revision state')&&r.case===match.case&&r.revision===revision&&outcomes.has(r.state),'Stale, repeated or mismatched recovery')
  if(ok(r.state))recovered++
  if(['stale','interrupted'].includes(r.state))blocked=true
  revision=stamp([revision,r.case,r.state])
 }
 const remaining=misses.slice(q.recoveries.length)
 const first=remaining[0]
 const action=blocked?'hold':!current.complete?'finish-first-pass':first?'challenge':'compare'
 const base={action,scope:current.scope,revision,firstPass:current.passed,required:current.required,recovered,unresolved:rows.length-current.passed-recovered,
  firstPassHit:current.hit,goal:q.history.goal,permission:false,counts,remaining:remaining.length}
 if(action!=='challenge')return base
 const [method,guide]=strategies[first.state]
 return {...base,case:first.case,method,guide,format:'exact',maxProposals:1,credit:'recovery-only'}
}
export function advance(q){
 need(shape(q,'comparison history'),'A complete history and a paired comparison are required')
 const progress=evolve(q.history)
 need(progress.complete&&progress.action==='compare','Cannot advance an incomplete or stale history')
 const decision=compareTrial(q.comparison)
 need(progress.scope===decision.scope,'Comparison is out of scope')
 const byId=new Map(q.history.events.map(e=>[e.case,e.state]))
 for(const row of q.comparison.cases)need(byId.get(row.id)===row.after.state,'Mismatched trial outcome')
 // A favorable subset cannot promote the candidate if the full run was incomplete or unsafe.
 const safe=q.history.events.every(e=>!['stale','interrupted','review-blocked'].includes(e.state))
 const covered=byId.size===q.comparison.cases.length
 const promoted=safe&&covered&&decision.keep&&progress.hit
 return {scope:progress.scope,permission:false,record:stamp([decision.record,progress.revision]),promoted,
  retained:promoted?q.comparison.candidate:q.comparison.baseline,
  nextGoal:promoted?progress.nextGoal:q.history.goal,objective:promoted?progress.objective:'increase-first-pass',
  reason:!safe?'hold':!decision.keep?decision.reason:!progress.hit?'below goal':!covered?'incomplete comparison':'verified gain'}
}
