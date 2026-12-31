// Read-only advice. Host capabilities, approval, ownership and dispatch stay separate.
import {ready,verifyBatch} from './ready.mjs'
import {receiveBatch} from './readiness.mjs'
const result=(mode,why,jobs=[])=>({mode,why,jobs,permission:false})
const need=x=>{if(!x)throw Error('Invalid coordination facts')}
export function coordinate(plan,team){
  if(!team)return result('solo',plan?.specialties?.length>1?'Keep shared timing with one owner. Use complementary skills together.':'A single outcome needs no extra handoff.')
  need(typeof team==='object'&&!Array.isArray(team)&&Object.keys(team).every(k=>['queue','evidence','slots','overheadMs','overlapMs','worker'].includes(k)))
  if(team.evidence!==undefined){
    const batch=receiveBatch(team.evidence)
    if(batch.results.some(x=>x.state==='recheck'))return result('hold','Recheck the failed or outdated evidence before handing off.')
    if(batch.results.some(x=>x.state==='review'))return result('review','An independent human decision is still required.')
  }
  if(team.worker!==undefined)need(typeof team.worker==='boolean')
  if(team.worker)return result('solo','A worker must not delegate again.')
  const {queue,slots,overheadMs,overlapMs}=team
  const selected=ready(queue)
  need(verifyBatch(queue,selected))
  if(!selected.length)return result('hold','No independent work is ready.')
  if(selected.length===1)return result('solo','One job is ready after checking dependencies and shared resources.')
  if(queue.some(q=>selected.includes(q.id)&&!q.resource))return result('solo','Identify independent outputs before suggesting a split.')
  if(slots===undefined||overheadMs===undefined||overlapMs===undefined)return result('solo','Capacity or handoff cost is unknown.')
  need(Number.isSafeInteger(slots)&&slots>=0&&slots<=256&&[overheadMs,overlapMs].every(x=>Number.isFinite(x)&&x>=0&&x<=86400000))
  if(slots<2||overlapMs<=overheadMs)return result('solo','The available workers or estimated savings do not justify a handoff.')
  return result('consider-parallel','Separate ready outputs can overlap beyond estimated handoff cost. Confirm host permission and check the combined result.',selected.slice(0,Math.min(slots,8)))
}
