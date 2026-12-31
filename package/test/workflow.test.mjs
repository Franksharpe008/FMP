import {test} from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
import {execFileSync} from 'node:child_process'
import {canReuse} from '../skills/fmp/scripts/engine.mjs'
import {createWorkflow,plan} from '../skills/fmp/scripts/workflow.mjs'
function step(id,depends=[],pure=true){
  return {id,version:'1',input:{n:1},depends,pure,
    async build(i,d){await delay(5);return {n:i.n+Object.values(d).reduce((n,v)=>n+v.n,0)}},
    verify:(v,i,d)=>v.n===i.n+Object.values(d).reduce((n,v)=>n+v.n,0)}
}
const task=()=>({project:'art',environment:'node20',steps:[step('a'),step('b',['a']),step('c',['b'])]})
const actions=r=>r.steps.map(e=>e.action)
test('Blood requires check, scope match and cost headroom',()=>{
  assert.equal(canReuse(true,true,true,.1,.078),true)
  for(const a of [[false,true,true,3,0],[true,false,true,3,0],[true,true,false,3,0],[true,true,true,.1,.08],[true,true,true,.049,0],[true,true,true,Infinity,0]]) assert.equal(canReuse(...a),false)
})
test('plan compares revisions without executing file content',()=>{
  const r=JSON.parse(execFileSync(process.execPath,['skills/fmp/scripts/fmp.mjs','plan','examples/plan.json','examples/revision.json']))
  assert.deepEqual(r.map(x=>x.action),['verify before reuse','run','run','run'])
  assert.deepEqual(r.map(x=>x.level),[1,1,2,3])
})
test('reuse requires fresh checks, with private cache and transitive invalidation',async()=>{
  const run=createWorkflow(),x=task()
  let n=0
  x.steps[0].verify=value=>{n++;return value.n===1}
  const a=await run(x)
  a.outputs.a.n=0
  x.steps[1].input.n=8
  const b=await run(x)
  assert.deepEqual(actions(b),['reused','built','built'])
  assert.equal(b.outputs.c.n,10)
  assert.equal(n,2)
  x.steps[0].version='2'
  assert.deepEqual(actions(await run(x)),['built','built','built'])
})
test('changing profile, environment or project and effect dependencies force rebuilds',async()=>{
  const run=createWorkflow(),x=task()
  await run(x)
  for(const f of ['profile','environment','project']){
    x[f]='other'
    assert.deepEqual(actions(await run(x)),['built','built','built'])
  }
  x.steps[0].pure=false
  await run(x)
  assert.deepEqual(actions(await run(x)),['built','built','built'])
})
test('invalid saved value invalidates its descendants and a failed rebuild cannot pass',async()=>{
  const x=task(),run=createWorkflow()
  await run(x)
  let n=0
  x.steps[0].verify=()=>++n===2
  assert.deepEqual(actions(await run(x)),['built','built','built'])
  await assert.rejects(run(x),/Verification failed/)
})
test('reject malformed plans before any build, including circular dependencies',async()=>{
  const x=task(),run=createWorkflow()
  x.steps[0].build=()=>assert.fail('must not run')
  x.steps[2].depends=['c']
  await assert.rejects(run(x),/Dependencies/)
  x.steps[2].depends=['a']
  x.steps[2].input=new Map()
  assert.throws(()=>plan(x),/JSON/)
  x.steps[2].input=null
  x.steps[2].verify='true'
  await assert.rejects(run(x),/verify/)
})
test('no cross-session sharing or concurrent cache mutation',async()=>{
  const x=task(),run=createWorkflow()
  const pending=run(x)
  await assert.rejects(run(x),/concurrent/)
  await pending
  assert.deepEqual(actions(await createWorkflow()(x)),['built','built','built'])
})
test('explicit immutable mode protects nested results across edits',async()=>{
  const run=createWorkflow({immutable:true}),x=task()
  const r=await run(x)
  assert.throws(()=>r.outputs.a.n=27,TypeError)
  assert.equal((await run(x)).outputs.c.n,3)
})
import {choosePath} from '../skills/fmp/scripts/workflow.mjs'
import {readFileSync} from 'node:fs'
const get=k=>JSON.parse(readFileSync(new URL('../examples/routing/'+k+'.json',import.meta.url)))
test('only matching measured routes can displace the current path',()=>{
  const scope=get('scope'),record=get('record')
  assert.equal(choosePath(scope,record).path,'candidate')
  for(const k of Object.keys(scope))assert.equal(choosePath({...scope,[k]:'new'},record).path,'current')
  assert.equal(choosePath(scope,null).path,'current')
  record.trial.fresh.runs[0].after='stale'
  assert.equal(choosePath(scope,record).path,'current')
})
test('a faster average cannot hide an expensive case',()=>{
  const scope=get('scope'),record=get('record')
  for(const r of record.trial.cases[0].runs)r.afterMs=.83*r.beforeMs
  assert.equal(choosePath(scope,record).path,'current')
})
test('route through the CLI is read only and accepts a real record',()=>{
  const r=JSON.parse(execFileSync(process.execPath,['skills/fmp/scripts/fmp.mjs','route','examples/routing/scope.json','examples/routing/record.json']))
  assert.equal(r.path,'candidate')
})
