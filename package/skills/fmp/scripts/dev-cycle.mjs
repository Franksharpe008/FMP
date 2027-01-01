// First Motion Protocol · Frank Sharpe · MIT. Bind the local scope before Blood reviews the evidence.
import {need,stamp} from './dev-workspace.mjs'
import {bindTrial,revisionOf,evaluateTrial} from './dev-evolve.mjs'
import {advise} from './advisor.mjs'
const shape=(a,k)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).sort().join(' ')===k
export function campaign(action,data,capacity){
 const result=advise(action,JSON.stringify(data),capacity)
 need(!result.error&&result.permission===false,result.error||'Check the trial inputs')
 return result
}
export function phase(q,lean=false){
 const history=bindTrial(q.history,lean),recoveries=q.recoveries
 need(Array.isArray(history.events)&&history.events.length<=1000&&Array.isArray(recoveries)&&recoveries.length<=history.events.length,'Invalid recovery log')
 return campaign(86,{history,recoveries,closed:!!q.closed})
}
export function adapt(q,lean=false){
 need(shape(q,'history recoveries'),'Expected a scoped history and ordered recovery outcomes')
 const {revision,next:{case:name,method,guide,format,maxProposals,credit,...row}}=phase(q,lean)
 const base={action:row.action,scope:row.scope,revision,...row}
 return row.action!=='challenge'?base:{...base,case:name,method,guide,format,maxProposals,credit}
}
export function advance(q){
 need(shape(q,'comparison history'),'A complete history and a paired comparison are required')
 const history=bindTrial(q.history),comparison=bindTrial(q.comparison)
 const row=evaluateTrial(35,{history,comparison})
 return {scope:row.scope,permission:false,record:stamp([stamp(q.comparison),revisionOf(history)]),...row}
}
