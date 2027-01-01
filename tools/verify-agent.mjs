import {draw,implementations,measure} from './verification.mjs'
import {strict as assert} from 'node:assert'
import {resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
if(process.argv.length!==4)throw Error('Provide a trusted baseline checkout and the local fmp-agent executable')
const root=resolve(process.argv[2]),binary=resolve(process.argv[3])
const pair=implementations(root)
let old={},next={}
for(const key of ['entry','task-entry','readiness','ready','specialists']){
 [old[key],next[key]]=await pair(key)
}
const native=(action,text)=>{
 const r=spawnSync(binary,[action],{input:text,encoding:'utf8'})
 assert.equal(r.status,0,r.stderr)
 return JSON.parse(r.stdout)
}
const catalog=old.entry.search()
assert.deepEqual(next.entry.search(),catalog)
assert.deepEqual(native('find',''),catalog)
assert.equal(catalog.length,103)
const {series,cases}=draw(13,catalog)
const attempt=fn=>{try{return fn()}catch{return 'error'}}
const check={
 queries(term){assert.deepEqual(next.entry.search(term),old.entry.search(term),term)},
 briefs(v){
  assert.deepEqual(next.entry.suggest(v),old.entry.suggest(v),v)
  assert.deepEqual(native('suggest',v),old.entry.suggest(v),v)
 },
 queues(queue){
  const a=attempt(()=>old.ready.ready(queue)),b=attempt(()=>next.ready.ready(queue))
  assert.deepEqual(b,a,JSON.stringify(queue))
  if(a!=='error')assert(next.ready.verifyBatch(queue,a))
 },
 reviews({current,destinations,proposal}){
  const receipt=old.readiness.assessBatch(current)
  assert.deepEqual(next.readiness.assessBatch(current),receipt)
  const payload={current,receipt,destinations,proposal}
  assert.deepEqual(next.readiness.routeBatch(payload),old.readiness.routeBatch(payload))
 },
 brainstorm(input){
  const v=native('brainstorm',input)
  const args=[resolve('package/skills/fmp/scripts/fmp.mjs'),'inspire','--brainstorm']
  assert.deepEqual(v,JSON.parse(spawnSync(process.execPath,args,{input,encoding:'utf8'}).stdout))
 }
}
for(const {name,label} of series){
 for(const item of cases[name])check[name](item)
 console.log(label,cases[name].length)
}
measure('routing',[old.entry,next.entry],cases.briefs)
