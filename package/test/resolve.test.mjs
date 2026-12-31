// First Move Protocol · Frank Sharpe · MIT
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolveWork} from '../skills/fmp/scripts/resolve.mjs'
const sample=JSON.parse(readFileSync(new URL('../examples/resolve/review.json',import.meta.url),'utf8'))
const expected={files:['list.CsV','APR.CSV'],stale:['002'],prices:[800,700,700],frames:4}
test('a repair keeps the correct parts and does not edit the proposal',()=>{
 const before=structuredClone(sample),result=resolveWork(sample)
 assert.deepEqual(result.kept,['files','frames'])
 assert.deepEqual(result.repaired,['stale','prices'])
 assert.deepEqual(result.answer,expected)
 assert.deepEqual(before,sample)
})
test('correct, partial, extra and unreadable answers are distinguishable',()=>{
 const {input}=sample
 assert.equal(resolveWork({input,candidate:expected}).source,'agreed')
 assert.deepEqual(resolveWork({input,candidate:{files:expected.files}}).repaired,['stale','prices','frames'])
 assert.equal(resolveWork({input,candidate:{...expected,extra:'unknown'}}).discarded,true)
 assert.deepEqual(resolveWork({input,candidate:null}).answer,expected)
 assert.equal(resolveWork({input}).source,'local')
})
test('unrecognized scopes and ambiguous references stop the check',()=>{
 for(const input of [{},{other:{}},{frames:{...sample.input.frames,step:0}},
 {frames:{first:-1,last:2,step:1}},{prices:{...sample.input.prices,protected:['missing']}},
 {prices:{...sample.input.prices,rows:[['A','East',700],['A','West',700]]}},
 {stale:{...sample.input.stale,run:' '}},{files:{names:['good.csv'],extension:'c.v'}}])
   assert.throws(()=>resolveWork({input}))
 assert.throws(()=>resolveWork({...sample,expected}))
})
test('the current run and version must both match exactly',()=>{
 const rows=[['a','01','V2'],['A','1','V2'],['00','01','v2'],['0','02','V1']]
 assert.deepEqual(resolveWork({input:{stale:{rows,run:'01',version:'V2'}}}).answer.stale,['A','00','0'])
})
test('direct and repaired outputs match independent labels on novel mixed records',()=>{
 let seed=0x34091
 const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n}
 for(let i=0;i<1000;i++){
  const doc={names:[],extension:'csv'}
  const prices={region:'north',protected:[],old:random(90),new:200,rows:[]}
  const stale={run:'A',version:'11',rows:[]}
  const frames={first:random(30),last:30+random(190),step:1+random(15)}
  const label={files:[],prices:[],stale:[],frames:0}
  for(let j=frames.first;j<=frames.last;j+=frames.step)label.frames++
  const size=1+random(30)
  for(let j=0;j<size;j++){
   const key='00'+i+'-'+j, suffix=random(5),version=random(4),state=random(4)
   const name=key+['.csv','.CsV','.CSV.bak','.cSv ','.txt'][suffix]
   doc.names.push(name)
   if(suffix<2)label.files.push(name)
   stale.rows.push([key,version&1?'B':'A',version&2?'12':'11'])
   if(version)label.stale.push(key)
   prices.rows.push([key,state===2?'North':'north',state===3?8+prices.old:prices.old])
   if(state===1)prices.protected.push(key)
   label.prices.push([200,prices.old,prices.old,prices.old+8][state])
  }
  const input={frames,stale,prices,files:doc}
  assert.deepEqual(resolveWork({input}).answer,label)
  assert.deepEqual(resolveWork({input,candidate:{frames:-1,prices:[],stale:[],files:['x']}}).answer,label)
 }
})
test('the packaged command accepts a document or stdin and rejects unsafe assumptions',()=>{
 const call=(body,args=[])=>spawnSync(process.execPath,['skills/fmp/scripts/fmp.mjs','resolve',...args],{input:JSON.stringify(body),encoding:'utf8'})
 for(const p of [call(sample),call({},['examples/resolve/review.json'])]){
  assert.equal(p.status,0,p.stderr)
  assert.deepEqual(JSON.parse(p.stdout).answer,expected)
 }
 const bad=call({input:{frames:{first:4,last:3,step:0}}})
 assert.equal(bad.status,1)
 assert.equal(bad.stdout,'')
})
