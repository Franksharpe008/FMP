// Repeatable differential checks against labels generated without either checker.
// No disk writes, model calls or network traffic.
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {reconcile,parseCSV} from '../../skills/fmp/scripts/reconcile.mjs'
import browser from '../../skills/fmp/scripts/batch.cjs'
import {factory} from './cases.mjs'
import {advise} from '../../skills/fmp/scripts/advisor.mjs'
const rounds=Number(process.argv[2]||1),interval=Number(process.argv[3]||0)
const series=advise(631,JSON.stringify([rounds,interval]),131072)
if(typeof series==='string')throw Error(series)
const key=rows=>rows.map(row=>JSON.stringify(row)).sort()
const t=performance.now()
for(const {round,seed,sizes} of series){
  const make=factory(seed)
  let records=0,findings=0
  for(const size of sizes){
    const {expected,returned,truth}=make(size)
    const csv=advise(632,JSON.stringify({expected,returned}),size>101?2097152:65536)
    const fresh={expected:parseCSV(csv.expected,'expected'),returned:parseCSV(csv.returned,'returned')}
    assert.deepEqual(fresh,{expected,returned})
    assert.deepEqual(key(reconcile(fresh).findings),key(truth))
    assert.deepEqual(key(browser.reconcile(fresh).findings),key(truth))
    records+=expected.length;findings+=truth.length
  }
  console.log(JSON.stringify({round,seed,batches:sizes.length,records,findings,elapsedMs:performance.now()-t}))
  if(round+1<rounds)await wait(Math.max(0,t+interval*1000*(round+1)-performance.now()))
}
