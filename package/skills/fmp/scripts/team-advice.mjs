// FMP · Frank Sharpe · MIT. The host validates the original evidence before planning.
import {wireQueue} from './ready.mjs'
import {receiveBatch} from './readiness.mjs'
import {advise} from './advisor.mjs'
const need=x=>{if(!x)throw Error('Invalid coordination facts')}
export function coordinate(decision,team){
  const {coordination,teamCheck:pace}=decision
  if(!team)return coordination??advise(112,'{"solo":false}')
  need(typeof team==='object'&&!Array.isArray(team)&&Object.keys(team).every(k=>['queue','evidence','slots','overheadMs','overlapMs','worker'].includes(k)))
  if(team.evidence!==undefined){
    const states=receiveBatch(team.evidence).results.map(row=>row.state)
    const hold=advise(112,JSON.stringify({states}))
    if(hold)return hold
  }
  if(team.worker!==undefined)need(typeof team.worker==='boolean')
  if(team.worker)return advise(6,'{"worker":true}')
  const {slots,overheadMs,overlapMs}=team
  const facts={queue:wireQueue(team.queue)}
  if([slots,overheadMs,overlapMs].every(v=>v!==undefined)){
    need(Number.isSafeInteger(slots)&&[overheadMs,overlapMs].every(Number.isFinite))
    Object.assign(facts,{slots,overheadMs,overlapMs})
  }
  if(pace&&pace.mode!=='assess')return coordination
  return advise(pace?435:6,JSON.stringify(facts),pace?131072:undefined)
}
