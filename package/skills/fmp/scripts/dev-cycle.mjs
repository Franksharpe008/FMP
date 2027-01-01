// First Motion Protocol · Frank Sharpe · MIT. Bind the local scope before Blood reviews the evidence.
import {need,stamp,exact} from './dev-workspace.mjs'
import {bindTrial,revisionOf,evaluateTrial} from './dev-evolve.mjs'
export const campaign=(action,data,capacity=16384)=>evaluateTrial(action,data,capacity)
function progress(q,lean,action){
 const history=bindTrial(q.history,lean),recoveries=q.recoveries
 need(Array.isArray(history.events)&&history.events.length<=1000&&Array.isArray(recoveries)&&recoveries.length<=history.events.length,'Invalid recovery log')
 return campaign(action,{history,recoveries,closed:!!q.closed})
}
export const phase=(q,lean=false)=>progress(q,lean,86)
export function adapt(q,lean=false){
 need(exact(q,'history recoveries'),'Expected a scoped history and ordered recovery outcomes')
 return progress(q,lean,496)
}
export function advance(q){
 need(exact(q,'comparison history'),'A complete history and a paired comparison are required')
 const history=bindTrial(q.history),comparison=bindTrial(q.comparison)
 const row=evaluateTrial(35,{history,comparison})
 return {scope:row.scope,permission:false,record:stamp([stamp(q.comparison),revisionOf(history)]),...row}
}
