// First Motion Protocol · Frank Sharpe · MIT
// Host binding and revision tags stay byte-compatible with saved journals.
import {need,worktree,stamp} from './dev-workspace.mjs'
import {advise} from './advisor.mjs'
import crypto from 'node:crypto'
const oneShot=typeof crypto.hash==='function'?v=>crypto.hash('sha256',JSON.stringify(v),'hex'):stamp
export function evaluateTrial(action,values){
 const verdict=advise(action,JSON.stringify(values),action===32?262144:16384)
 need(!verdict.error&&verdict.permission===false,verdict.error||'Check the trial inputs')
 return verdict
}
export function bindTrial(request,lean=false){
 const sign=lean===true?oneShot:stamp
 const {controls}=worktree(115,{scope:request.scope??null})
 return {...request,scope:sign(controls)}
}
export function revisionOf(history,lean=false){
 const sign=lean===true?oneShot:stamp
 let revision=history.scope
 for(const row of history.events)revision=sign([revision,row.case,row.state,row.policy])
 return revision
}
export function evolve(request,lean=false){
 const h=bindTrial(request,lean)
 const row=evaluateTrial(33,h)
 return {scope:row.scope,revision:revisionOf(h,lean),...row}
}
export function compareTrial(r){
 const row=evaluateTrial(32,bindTrial(r))
 return {scope:row.scope,record:stamp(r),...row,pairedSpeed:row.pairedSpeed??null}
}
