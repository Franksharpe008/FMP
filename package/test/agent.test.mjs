import {test} from 'node:test'
import assert from 'node:assert/strict'
import {completion,digest} from '../skills/fmp/scripts/engine.mjs'
import {focus,resolveTask} from '../skills/fmp/scripts/agent.mjs'
const sample={attempt:'current',tool:'read',inputDigest:digest('first')}
const done={...sample,status:'completed'}
const opts={input:{rows:[2,4,5]},scope:{project:'unit',profile:'model',environment:'dev',evaluator:'even'},verify:(i,v)=>v===i.rows.filter(x=>x%2===0).length}
const route=(name,run)=>({name,tool:'count',run})
test('Blood checks a fresh observation and an independently verified result',()=>{
 assert.ok(completion(sample,done,true).accepted)
 for(const e of [null,{...done,attempt:'old'},{...done,inputDigest:digest('other')},{...done,tool:'guess'},{...done,status:'started'}])
  assert.equal(completion(sample,e,true).accepted,false)
 for(const v of [false,undefined,1,'yes'])assert.equal(completion(sample,done,v).accepted,false)
})
test('recover automatically while isolating input, then stop immediately on success',async()=>{
 let attempts=0
 const strategies=[route('model',(i,req)=>{i.rows.length=0;return {event:{...req,status:'completed'},answer:0}}),
 route('native',(i,req,reason)=>{assert.equal(reason,'answer failed');attempts++;return {event:{...req,status:'completed'},answer:i.rows.reduce((n,x)=>n+Number(x%2===0),0)}}),
 route('extra',()=>{attempts++})]
 const out=await resolveTask({...opts,strategies})
 assert.equal(out.state,'verified');assert.equal(out.answer,2);assert.equal(out.trace.length,2);assert.equal(attempts,1)
 assert.deepEqual(opts.input.rows,[2,4,5])
})
test('stale proofs, unverified statements and a throwing adapter never satisfy a task',async()=>{
 let event
 const strategies=[route('first',(_,req)=>{event={...req,status:'completed'};return {answer:2}}),route('second',()=>({event,answer:2})),route('error',()=>{throw Error('local')})]
 const out=await resolveTask({...opts,strategies})
 assert.equal(out.state,'unresolved');assert.equal(out.answer,undefined)
 assert.deepEqual(out.trace.map(r=>r.reason),['missing tool event','different attempt','execution failed'])
 await assert.rejects(resolveTask({...opts,strategies:[strategies[0],strategies[0]]}))
})
test('cancellation prevents callbacks and late results are refused',async()=>{
 let calls=0
 const strategies=[route('late',async(_,req)=>{calls++;await new Promise(r=>setTimeout(r,15));return {event:{...req,status:'completed'},answer:2}})]
 assert.equal((await resolveTask({...opts,strategies,signal:AbortSignal.abort()})).state,'cancelled')
 assert.equal(calls,0)
 assert.equal((await resolveTask({...opts,strategies,budgetMs:3})).state,'time budget')
})
test('short guidance is limited by model and check count',()=>{
 const cards=['alpha','bravo','charlie'].map(id=>({id,tags:['ticket',id],lesson:'Check the full request.',eligible:true,profile:'unit'}))
 const text='ticket alpha bravo charlie'
 assert.equal(focus(text,cards,'unit').length,2)
 assert.deepEqual(focus(text,cards,'other'),[])
 assert.deepEqual(focus('unrelated',cards,'unit'),[])
})

import {restartFlags} from '../skills/fmp/scripts/engine.mjs'
import {execFileSync} from 'node:child_process'
test('paired restart flags from the command line preserve identifiers exactly',()=>{
 const rows=[['R','01','R','01'],['R','01','r','01'],['R','01','R','1'],['1','2','2','1']]
 assert.deepEqual(JSON.parse(execFileSync(process.execPath,['skills/fmp/scripts/fmp.mjs','check-runs'],{input:JSON.stringify(rows)})),{stale:[false,true,true,true]})
 for(const bad of [[],[null],[['r','a','r']],[[1,'a','r','a']],[['a','b','a',' ']], [new Array(4)]])assert.throws(()=>restartFlags(bad))
})
test('all combinations of exact labels match an independent tuple comparison',()=>{
 const ids=['0','00','X','x','é','e\u0301']
 const rows=ids.flatMap(a=>ids.flatMap(b=>ids.flatMap(c=>ids.map(d=>[a,b,c,d]))))
 assert.deepEqual(restartFlags(rows),rows.map(r=>JSON.stringify(r.slice(0,2))!==JSON.stringify(r.slice(2))))
})
