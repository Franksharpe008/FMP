import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {shift, verifyShift,schedule} from '../skills/fmp/scripts/shift.mjs'
import {handoffGate,checkShift} from '../skills/fmp/scripts/engine.mjs'
const read=n=>JSON.parse(readFileSync(new URL('../examples/shift/'+n+'.json',import.meta.url)))
const plans=read('cases'),ref=read('reference')
const job=(id,proposal=null)=>({protocol:'fmp/shift/1',id,revision:'R1',task:plans[id],proposal})
test('Blood refuses any missing, malformed or expired clearance',()=>{
 assert.equal(handoffGate(false,true,false),'reject')
 assert.equal(handoffGate(true,null,false),'reject')
 assert.equal(handoffGate(true,true,undefined),'reject')
 assert.equal(handoffGate(true,false,false),'resolve')
 assert.equal(handoffGate(true,true,false),'accept_check')
 assert.equal(handoffGate(true,true,true),'human_review')
})
test('independent Blood validation catches closures, deadlines, overlap and prerequisites',()=>{
 const t={closed:{A:[1],B:[],C:[]},jobs:[['AB',0,4,1,[]],['C',0,5,1,[0]],['B',0,6,2,[]]]}
 assert.equal(checkShift(t,[0,1,1]),true)
 for(const a of [[1,3,2],[0,0,1],[0,1,0],[0,1,5],[0,-1,1],[0,1],[0,1,0.8]])assert.equal(checkShift(t,a),false)
})
test('six independently solved factories, wrong holds and changed inputs',()=>{
 for(const [key,correct] of Object.entries(ref)){
  const req=job(key,correct==='HOLD'?Array(8).fill(0):'HOLD')
  const result=shift(req)
  assert.deepEqual(result.answer,correct)
  assert.equal(result.state,correct==='HOLD'?'hold':'verified-plan')
  assert.equal(result.source,'software-repair')
  assert.equal(verifyShift({request:req,receipt:result}).matched,true)
  const other=job(key,correct)
  assert.equal(shift(other).source,'unchanged')
  assert.throws(()=>verifyShift({request:other,receipt:result}),/changed/)
  req.task=structuredClone(req.task);req.task.closed.C.push(60)
  assert.throws(()=>verifyShift({request:req,receipt:result}),/changed/)
 }
})
test('missing inputs or incomplete search never become a proven hold',()=>{
 assert.throws(()=>schedule(plans.S0,1),/incomplete/)
 assert.throws(()=>shift({...job('S0'),proposal:undefined}))
 assert.throws(()=>shift({...job('S0'),task:{...plans.S0,extra:'x'}}))
 assert.throws(()=>shift({...job('S0'),task:{closed:{A:[],B:[],C:[]},jobs:[['A',0,9,1,[0]]]}}))
})
test('new CLI processes must reject revoked and substituted shift receipts',()=>{
 const call=(args,data,exit=0)=>{
  const p=spawnSync(process.execPath,[fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url)),'shift',...args],{input:JSON.stringify(data),encoding:'utf8'})
  assert.equal(p.status,exit,p.stderr);return exit===1?null:JSON.parse(p.stdout)
 }
 const request=job('S3'),receipt=call([],request)
 assert.equal(call(['--verify'],{request,receipt}).matched,true)
 call(['--verify'],{request:{...request,revision:'R2'},receipt},1)
 call(['--verify'],{request,receipt:{...receipt,source:'unchanged'}},1)
 assert.equal(call([],job('S1'),2).state,'hold')
})
