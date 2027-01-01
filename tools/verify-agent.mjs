import {draw} from './verification.mjs'
import {strict as assert} from 'node:assert'
import {performance} from 'node:perf_hooks'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
if(process.argv.length!==4)throw Error('Provide a trusted baseline checkout and the local fmp-agent executable')
const root=resolve(process.argv[2]),binary=resolve(process.argv[3])
const here=resolve('package/skills/fmp/scripts')
const src=(dir,key)=>import(pathToFileURL(dir+'/'+key+'.mjs'))
const prev=root+'/package/skills/fmp/scripts'
let old={},next={}
for(const key of ['entry','task-entry','readiness','ready','specialists']){
 old[key]=await src(prev,key);next[key]=await src(here,key)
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
const {queries,briefs,queues,reviews,brainstorm}=draw(6,catalog)
for(const term of queries)assert.deepEqual(next.entry.search(term),old.entry.search(term),term)
console.log('directory queries',queries.length)
for(const v of briefs){
 assert.deepEqual(next.entry.suggest(v),old.entry.suggest(v),v)
 assert.deepEqual(native('suggest',v),old.entry.suggest(v),v)
}
console.log('briefs old vs new and native',briefs.length)
const attempt=fn=>{try{return fn()}catch{return 'error'}}
for(const queue of queues){
 const a=attempt(()=>old.ready.ready(queue)),b=attempt(()=>next.ready.ready(queue))
 assert.deepEqual(b,a,JSON.stringify(queue))
 if(a!=='error')assert(next.ready.verifyBatch(queue,a))
}
console.log('queue cases',queues.length)
for(const {current:x,destinations,proposal} of reviews){
 const a=old.readiness.assessBatch(x)
 assert.deepEqual(next.readiness.assessBatch(x),a)
 const payload={current:x,receipt:a,destinations,proposal}
 assert.deepEqual(next.readiness.routeBatch(payload),old.readiness.routeBatch(payload))
}
console.log('evidence & receiving policy',reviews.length)
for(const text of brainstorm){
 const v=native('brainstorm',text)
 const run=spawnSync(process.execPath,[here+'/fmp.mjs','inspire','--brainstorm'],{input:text,encoding:'utf8'})
 assert.deepEqual(v,JSON.parse(run.stdout))
}
console.log('brainstorm',brainstorm.length)
let timed=[[],[]]
for(let i=0;i<26;i++)for(const side of [i%2,1-i%2]){
 const x=side?next:old
 let t=performance.now()
 for(const q of briefs)x.entry.suggest(q)
 let took=performance.now()-t
 if(i>3)timed[side].push(took)
}
console.log('median ms per 47 routing calls',timed.map(a=>{a.sort((a,b)=>a-b);return (a[10]+a[11])/2}))
