import test from 'node:test'
import assert from 'node:assert/strict'
import {createLive} from '../skills/fmp/scripts/live.mjs'
import {cycleBatch} from '../skills/fmp/scripts/cycle.mjs'
const task=(id,n)=>({id,request:{goal:'Measure motion',work:{input:{frames:{first:1,last:n,step:1}}}}})
const jobs=[task('a',10),task('b',22)]
function run(f,jobs,revision=null,audit=false){return JSON.parse(f(JSON.stringify({jobs,revision,audit})))}
test('exact snapshot, one change, same ID, reorder, removal and audit',()=>{
 const f=createLive(),a=run(f,jobs)
 assert.equal(a.computed,2)
 const changed=[task('b',17),jobs[0]],b=run(f,changed,a.revision)
 assert.equal(b.reused,1);assert.equal(b.computed,1)
 assert.deepEqual(b.batch,cycleBatch(changed))
 const c=run(f,[jobs[0]],b.revision)
 assert.equal(c.batch.items.length,1);assert.equal(c.reused,1)
 const d=run(f,jobs,c.revision,true)
 assert.equal(d.computed,2);assert.equal(d.reused,0)
})
test('stale branches, cross-worker revisions and broken batches do not commit',()=>{
 const f=createLive(),a=run(f,jobs)
 assert.throws(()=>run(f,jobs,null))
 assert.throws(()=>run(createLive(),jobs,a.revision))
 assert.throws(()=>run(f,[task('a',1),task('b',0)],a.revision))
 assert.throws(()=>run(f,[jobs[0],jobs[0]],a.revision))
 const b=run(f,jobs,a.revision)
 assert.equal(b.reused,2)
 assert.throws(()=>run(f,jobs,a.revision))
})
test('outstanding review stays open across reuse, unchanged work receives a full periodic check',()=>{
 const f=createLive(),q=[{id:'review',request:{goal:'Assess lookup',adaptation:{language:'ruby',source:'s'}}}]
 let r=run(f,q)
 assert.equal(r.batch.state,'review')
 for(let i=1;i<=16;i++){
  r=run(f,q,r.revision);assert.equal(r.batch.state,'review')
 }
 assert.equal(r.computed,1)
})
test('changed constraints, candidate, goal and exceptions invalidate protected corrections',()=>{
 let a={id:'p',request:{goal:'Prices',work:{input:{prices:{region:'US',protected:['001'],rows:[['001','US',1],['002','US',1]],old:1,new:2}},candidate:{prices:[2,2]}}}}
 let rev=null; const f=createLive()
 for(const edit of [()=>{},()=>a.request.work.input.prices.protected=['002'],()=>a.request.work.candidate.prices=[2,1],()=>a.request.goal='Review prices']){
  edit()
  const out=run(f,[a],rev);rev=out.revision;assert.equal(out.computed,1);assert.deepEqual(out.batch,cycleBatch([a]))
 }
})
test('sparse replacements keep unresolved rows, force a full audit and rollback failed edits',()=>{
 const f=createLive()
 const call=o=>JSON.parse(f(JSON.stringify(o)))
 const review={id:'outstanding',request:{goal:'Check',adaptation:{language:'new',source:'a'}}}
 const first=run(f,[...jobs,review])
 assert.throws(()=>call({revision:first.revision,patch:[task('absent',1)]}))
 assert.throws(()=>call({revision:first.revision,patch:[task('a',0)]}))
 const second=call({revision:first.revision,patch:[task('a',17)]})
 assert.equal(second.delta,true)
 assert.equal(second.batch.items.length,1)
 assert.deepEqual(second.batch.review,['outstanding'])
 assert.equal(second.batch.state,'review')
 const last=call({revision:second.revision,patch:[task('b',6)],audit:true})
 assert.equal(last.delta,false)
 assert.deepEqual(last.batch,cycleBatch([task('a',17),task('b',6),review]))
})
