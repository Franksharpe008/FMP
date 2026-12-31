import test from 'node:test'
import assert from 'node:assert/strict'
import {ready,verifyBatch} from '../skills/fmp/scripts/ready.mjs'
import {execFileSync} from 'node:child_process'
const queue=[{id:'finishing',state:'open',resource:'line',requires:['prep']},
 {id:'prep',state:'done',requires:[]},{id:'paint',state:'open',resource:'line',requires:[]},
 {id:'handoff',state:'open',requires:['finishing']},{id:'on-hold',state:'hold',requires:[]},
 {id:'meet',state:'open',requires:[]}]
test('honor constraints and verify coverage, collisions, prerequisites and order',()=>{
  assert.deepEqual(ready(queue),['finishing','meet'])
  for(const v of [['finishing'],['paint','meet'],['meet','finishing'],['finishing','handoff','meet'],['on-hold'],null])assert.equal(verifyBatch(queue,v),false)
  const busy=[...queue,{id:'busy',state:'running',requires:[],resource:'line'}]
  assert.deepEqual(ready(busy),['meet'])
  const actual=JSON.parse(execFileSync(process.execPath,['skills/fmp/scripts/fmp.mjs','ready'],{input:JSON.stringify(busy)}))
  assert.deepEqual(actual,{batch:['meet'],verified:true})
})
test('closed queue and invalid dependencies fail safely',()=>{
  assert.deepEqual(ready([queue[4]]),[])
  for(const q of [[queue[0]],[queue[1],queue[1]],[{...queue[1],requires:['prep']}],[{...queue[1],requires:['meet']},queue.at(-1)],[{...queue[1],state:'todo'}]])assert.throws(()=>ready(q))
})
