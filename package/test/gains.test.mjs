// First Move Protocol · Frank Sharpe · MIT
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {gains} from '../skills/fmp/scripts/gains.mjs'
import {cycleBatch,cycle} from '../skills/fmp/scripts/cycle.mjs'
import {pairedGain} from '../skills/fmp/scripts/engine.mjs'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const call=(args,input)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',input:JSON.stringify(input)})
function sample(){
 const roster=[1,2,3,4].map(n=>({id:'job'+n,input:{n},expected:[n],reserved:n===4}))
 const observations=roster.flatMap(({id,input,expected})=>[1,2,3].map(repeat=>({id,input,repeat,before:expected,after:expected,beforeMs:100,afterMs:50})))
 return {scope:'offline-replay',repeats:3,roster,observations}
}
test('an equal-quality 2x gain must hold in every declared pair',()=>{
 const s=sample(),g=gains(s)
 assert.equal(g.atLeastDouble,12);assert.equal(g.wins,12);assert.equal(g.allObservedGained,true)
 assert.equal(call(['gains'],s).status,0)
 s.observations.at(-1).afterMs=86
 const r=call(['gains'],s)
 assert.equal(r.status,2);assert.equal(JSON.parse(r.stdout).wins,11)
})
test('ties, slowdowns and failed controls cannot hide behind faster rows',()=>{
 for(const row of [{afterMs:100},{afterMs:105},{after:[]},{afterMs:0.0001},{beforeMs:null},{beforeMs:NaN}]){
  const s=sample();Object.assign(s.observations[0],row)
  const r=gains(s);assert.equal(r.state,'review');assert.equal(r.wins,11)
 }
})
test('no acceleration for a wrong baseline and no credit for slower repairs',()=>{
 const s=sample();s.observations[1].before=null
 let g=gains(s)
 assert.equal(g.atLeastDouble,11);assert.equal(g.reasons.accuracy,1)
 s.observations[1].afterMs=101;g=gains(s)
 assert.equal(g.allObservedGained,false);assert.equal(g.issues[0].reason,'slower')
})
test('missing trials stay in the denominator and stop a combined cycle',()=>{
 const s=sample();s.observations.pop()
 const r=cycle({goal:'Inspect output',gains:s})
 assert.equal(r.state,'review');assert.equal(r.result.gains.issues[0].reason,'missing')
 assert.equal(r.result.gains.total,12);assert.equal(r.result.gains.wins,11)
})
test('duplicate inputs and changed or missing evidence fail closed',()=>{
 for(const edit of [x=>x.roster[3].reserved=false,x=>x.roster[3].input=x.roster[0].input,
 x=>x.observations[0].id='other',x=>x.observations[0].input='wrong',x=>x.observations[0].repeat=2,
 x=>delete x.observations[1].after,x=>x.roster[2].id=x.roster[0].id,x=>x.repeats=1]){
  const s=sample();edit(s);assert.throws(()=>gains(s))
 }
})
test('Blood enforces the 15% floor, quality and conservative timer bounds',()=>{
 assert.equal(pairedGain(true,true,100,85),2)
 assert.equal(pairedGain(true,true,100,85.001),0)
 assert.equal(pairedGain(false,true,5,6),-1)
 assert.equal(pairedGain(true,false,700000,1),-2)
 assert.equal(pairedGain(true,true,700000,350000),2)
 assert.equal(pairedGain(true,true,0,1),-4)
})
const tasks=()=>[
 {id:'a',request:{goal:'Select files',work:{input:{files:{names:['x.JS','x.Js.tmp'],extension:'js'}}}}},
 {id:'b',request:{goal:'Inspect changes',adaptation:{language:'Unknown',source:'a'}}}
]
test('batch preserves each original check and unresolved job across the CLI',()=>{
 const jobs=tasks(),r=call(['cycle','--batch'],jobs)
 assert.equal(r.status,2);const result=JSON.parse(r.stdout)
 assert.deepEqual(result.review,['b']);assert.deepEqual(result.items.map(j=>j.value),jobs.map(j=>cycle(j.request)))
 assert.deepEqual(result.items[0].value.result.checked.answer.files,['x.JS'])
})
test('batch rejects invalid IDs, unknown jobs, state changes and partial returns',()=>{
 for(const edit of [x=>x[1].id='a',x=>x[1].request.previous=null,x=>x[1].request.unknown=true,x=>x[1].request=null,x=>x[1].id='']){
  const jobs=tasks();edit(jobs);assert.throws(()=>cycleBatch(jobs))
 }
 const jobs=tasks();jobs[1].request.broken=1
 const r=call(['cycle','--batch'],jobs);assert.equal(r.status,1);assert.equal(r.stdout,'')
 assert.equal(call(['cycle','--batch','--save'],tasks()).status,1)
 assert.throws(()=>cycleBatch([]));assert.throws(()=>cycleBatch(Array(129).fill({})))
})
test('a majority win cannot certify an all-input win through the normal cycle',()=>{
 const sample=n=>({id:'c'+n,input:n,expected:n,runs:Array.from({length:5},()=>({before:n,after:n,beforeMs:100,afterMs:40}))})
 const trial={id:'win',tags:['example','speed'],lesson:'Preserve the original result.',cases:[1,2,3].map(sample),fresh:sample(4)}
 const request={goal:'Check throughput',trials:[trial]}
 assert.equal(cycle(request).state,'checked')
 trial.fresh.runs[4].afterMs=102
 const result=cycle(request)
 assert.equal(result.result.iterations.rounds[0].keep,true)
 assert.equal(result.state,'review')
 assert.equal(result.result.trialCoverage.wins,19)
 assert.equal(result.result.trialCoverage.issues[0].id,'c4')
 assert.equal(call(['cycle'],request).status,2)
})
