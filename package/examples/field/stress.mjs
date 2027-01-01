// Repeatable differential checks against labels generated without either checker.
// No disk writes, model calls or network traffic.
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {reconcile,parseCSV} from '../../skills/fmp/scripts/reconcile.mjs'
import browser from '../../skills/fmp/scripts/batch.cjs'
const rounds=Number(process.argv[2]||1),interval=Number(process.argv[3]||0)
if(!Number.isInteger(rounds)||rounds<1||rounds>200||!Number.isInteger(interval)||interval<0||interval>60) throw Error('Use 1–200 rounds with a 0–60 second interval')
import {factory} from './cases.mjs'
function csv(rows,header){
  return [header,...rows.map(row=>Object.values(row).map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','))].join('\r\n')
}
const key=rows=>rows.map(row=>JSON.stringify(row)).sort()
const t=performance.now()
for(let round=0;round<rounds;round++){
  const seed=91735317+round*8459
  const make=factory(seed)
  let records=0,findings=0
  for(let i=0;i<101;i++){
    const {expected,returned,truth}=make(i===100?4800:1+(i*43+round*7)%101)
    const fresh={expected:parseCSV(csv(expected,'id,run,value,keep'),'expected'),returned:parseCSV(csv(returned,'id,run,value'),'returned')}
    assert.deepEqual(fresh,{expected,returned})
    assert.deepEqual(key(reconcile(fresh).findings),key(truth))
    assert.deepEqual(key(browser.reconcile(fresh).findings),key(truth))
    records+=expected.length;findings+=truth.length
  }
  console.log(JSON.stringify({round,seed,batches:101,records,findings,elapsedMs:performance.now()-t}))
  if(round+1<rounds)await wait(Math.max(0,t+interval*1000*(round+1)-performance.now()))
}
