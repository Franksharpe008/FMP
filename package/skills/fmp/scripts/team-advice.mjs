// FMP · Frank Sharpe · MIT. The host validates the original evidence before planning.
import {wireQueue} from './ready.mjs'
import {receiveBatch} from './readiness.mjs'
import {advise} from './advisor.mjs'
const need=x=>{if(!x)throw Error('Invalid coordination facts')}
export function coordinate(plan,team){
  if(!team)return {mode:'solo',why:plan?.specialties?.length>1?'Keep shared timing with one owner. Use complementary skills together.':'A single outcome needs no extra handoff.',jobs:[],permission:false}
  need(typeof team==='object'&&!Array.isArray(team)&&Object.keys(team).every(k=>['queue','evidence','slots','overheadMs','overlapMs','worker'].includes(k)))
  let evidenceState='none'
  if(team.evidence!==undefined){
    const {results}=receiveBatch(team.evidence)
    evidenceState=results.some(x=>x.state==='recheck')?'recheck':results.some(x=>x.state==='review')?'review':'ready'
    if(evidenceState!=='ready')return advise(6,JSON.stringify({evidenceState}))
  }
  if(team.worker!==undefined)need(typeof team.worker==='boolean')
  if(team.worker)return advise(6,'{"worker":true}')
  const {slots,overheadMs,overlapMs}=team
  const facts={queue:wireQueue(team.queue),evidenceState}
  if([slots,overheadMs,overlapMs].every(v=>v!==undefined)){
    need(Number.isSafeInteger(slots)&&[overheadMs,overlapMs].every(Number.isFinite))
    Object.assign(facts,{slots,overheadMs,overlapMs})
  }
  return advise(6,JSON.stringify(facts))
}
