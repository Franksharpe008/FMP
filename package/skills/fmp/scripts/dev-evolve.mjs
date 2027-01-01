// First Motion Protocol · Frank Sharpe · MIT
// Host binding and revision tags stay byte-compatible with saved journals.
import {need,id,stamp} from './dev-workspace.mjs'
import {advise} from './advisor.mjs'
import crypto from 'node:crypto'
const oneShot=typeof crypto.hash==='function'?v=>crypto.hash('sha256',JSON.stringify(v),'hex'):stamp
function controls(b,sign=stamp){
 need(b && typeof b==='object' && !Array.isArray(b) && Object.keys(b).length===5 &&
      Object.hasOwn(b,'project') && Object.hasOwn(b,'environment') && Object.hasOwn(b,'evaluator') && Object.hasOwn(b,'model') && Object.hasOwn(b,'version'),
      'Freeze the project, environment, evaluator, model and version')
 id(b.project);id(b.environment);id(b.evaluator);id(b.model);id(b.version)
 return sign([b.project,b.environment,b.evaluator,b.model,b.version])
}
export function evaluateTrial(action,values){
 const verdict=advise(action,JSON.stringify(values),action===32?262144:16384)
 need(!verdict.error&&verdict.permission===false,verdict.error||'Check the trial inputs')
 return verdict
}
export function bindTrial(request,lean=false){
 const sign=lean===true?oneShot:stamp
 return {...request,scope:controls(request.scope,sign)}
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
