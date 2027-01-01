// First Motion Protocol · Frank Sharpe · MIT
// Bind the validated scope in journal order. The comparison stamp uses original host bytes.
import {worktree,stamp} from './dev-workspace.mjs'
import crypto from 'node:crypto'
export function evaluateTrial(action,values,capacity=action===32?262144:16384){
 return worktree(action,values,capacity,'Check the trial inputs')
}
export function bindTrial(request,lean=false){
 return {...request,scope:worktree(552,{scope:request.scope??null}).scope}
}
export function revisionOf(history,lean=false){
 const sign=lean===true&&typeof crypto.hash==='function'?v=>crypto.hash('sha256',JSON.stringify(v),'hex'):stamp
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
