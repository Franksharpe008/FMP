// Frank Sharpe · FMP · MIT. Only host-verified records. No execution or write permission.
import {need,stamp} from './dev-workspace.mjs'
import {bindTrial,revisionOf,evaluateTrial} from './dev-evolve.mjs'
const shape=(a,k)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).sort().join(' ')===k
export function adapt(q,lean=false){
 need(shape(q,'history recoveries'),'Expected a scoped history and ordered recovery outcomes')
 const history=bindTrial(q.history,lean),recoveries=q.recoveries
 need(Array.isArray(history.events)&&history.events.length<=1000&&Array.isArray(recoveries)&&recoveries.length<=history.events.length,'Invalid recovery log')
 let revision=revisionOf(history,lean)
 const revisions=[]
 for(const r of recoveries){
  revisions.push(revision)
  revision=stamp([revision,r.case,r.state])
 }
 const {case:name,method,guide,format,maxProposals,credit,...row}=evaluateTrial(34,{history,recoveries,revisions})
 const base={action:row.action,scope:row.scope,revision,...row}
 return row.action!=='challenge'?base:{...base,case:name,method,guide,format,maxProposals,credit}
}
export function advance(q){
 need(shape(q,'comparison history'),'A complete history and a paired comparison are required')
 const history=bindTrial(q.history),comparison=bindTrial(q.comparison)
 const row=evaluateTrial(35,{history,comparison})
 return {scope:row.scope,permission:false,record:stamp([stamp(q.comparison),revisionOf(history)]),...row}
}
