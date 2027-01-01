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
const names=catalog.map(o=>o.name)
const queries=[...names,...new Set(catalog.map(x=>x.purpose).join(' ').toLowerCase().match(/[a-z0-9]+/g)),...names.map(k=>'fmp '+k)]
for(const term of queries)assert.deepEqual(next.entry.search(term),old.entry.search(term),term)
console.log('directory queries',queries.length)
const briefs=['hello','Please check the CSV files.','I want a logo.','Brainstorm a business idea.','review this code for bugs','Write a new animation for our site.','Before I mentioned FMP how did you use it?',
  "what do you think of my creation FMP skill?",
  "fix this bug in my code",
  "review this code for bugs",
  "build me a landing page for my bakery",
  "write a poem about the sea",
  "no need for FMP, write a poem",
  "Give feedback on First Move Protocol",
  "What is your opinion of the FMP skill?",
  "fix the bug, don't touch tests",
  "Don't fix the bug",
  "Review my animation",
  "What projects are on my desk?",
  "Find the bug in this file",
  "Send two agents to review this code",
  "Make two animations for a silent short",
  "Skip FMP for this logo",
  "Check the invoices",
  "Check this landing page for typos only",
  "Should I install a music app?",
  "Build a 3D scene with a glass bell and web audio",
  "Could you fix that regression in checkout?",
  "Any feedback on my FMP setup?",
  "What are your thoughts on First Move Protocol?",
  "Please look over my code for errors.",
  "Make a homepage for a neighborhood bakery.",
  "Compose a short poem for a gardener.",
  "Imagine a five-second motion piece for a library.",
  "Give me two ideas for an illustration.",
  "I need a soundscape for a miniature train.",
  "Keep FMP off for this task. Write a headline.",
  "Can I install this music app?",
  "What is the difference between a site and a page?",
  "Don't review my code.",
  "Will the website load on my phone?",
  "Please skip FMP and write a poster.",
  "Check this invoice for a duplicate fee.",
  "Find the root cause of a bug in my app.",
  "What's next? Please make a short film.",
  "Leave the layout untouched and fix this bug.",
  "Are there any updates on my last poster?"]
for(const v of briefs){
 assert.deepEqual(next.entry.suggest(v),old.entry.suggest(v),v)
 assert.deepEqual(native('suggest',v),old.entry.suggest(v),v)
}
console.log('briefs old vs new and native',briefs.length)
let random=17592132
const draw=n=>(random=(random*1664525+1013904223)>>>0)%n
const choose=a=>a[draw(a.length)]
const attempt=fn=>{try{return fn()}catch{return 'error'}}
for(let i=0;i<800;i++){
 let queue=[]
 for(let j=0;j<1+draw(40);j++){
   let t={id:'q'+j,state:choose(['open','done','hold','running','open']),requires:[]}
   if(draw(5))t.resource='r'+draw(8)
   if(j&&draw(2))t.requires.push('q'+draw(j+1))
   queue.push(t)
 }
 if(draw(2))queue.reverse()
 const a=attempt(()=>old.ready.ready(queue)),b=attempt(()=>next.ready.ready(queue))
 assert.deepEqual(b,a,JSON.stringify(queue))
 if(a!=='error')assert(next.ready.verifyBatch(queue,a))
}
console.log('queue cases',800)
for(let i=0;i<500;i++){
 let x={protocol:'fmp/readiness/1',batch:'q',items:[],now:40,revision:i}
 const proposal={},destinations={ready:'green',review:'amber',recheck:'red'}
 for(let j=0;j<1+draw(40);j++){
  const id='item'+j,work={artifact:'shelf '+j,version:'v0002',run:'007'}
  const proof={...work,author:'user',by:'reviewer',checks:{foo:true,bar:true},expires:41}
  const entry={id,human:draw(6)===2,tests:['foo','bar'],work,proof,needs:j&&draw(2)?['item'+draw(j)]:[]}
  switch(draw(11)){case 0: proof.run='7';break;case 1:proof.by='user';break;case 2:proof.checks.foo=false;break;case 3:proof.expires=40;break;case 4:entry.proof=null;break}
  x.items.push(entry)
  proposal[id]=choose(Object.values(destinations))
 }
 if(draw(2))x.items.reverse()
 const a=old.readiness.assessBatch(x)
 assert.deepEqual(next.readiness.assessBatch(x),a)
 const payload={current:x,receipt:a,destinations,proposal:draw(2)?proposal:null}
 assert.deepEqual(next.readiness.routeBatch(payload),old.readiness.routeBatch(payload))
}
console.log('evidence & receiving policy',500)
const cases=['Brainstorm one change for my business. My prices have to stay put.','Brainstorm one change for my business. My customers hate leaving the car all day.','Brainstorm a short film. Static shot.','Brainstorm an idea. No need for FMP.','Edit only the headline.']
for(const text of cases){
 const v=native('brainstorm',text)
 const run=spawnSync(process.execPath,[here+'/fmp.mjs','inspire','--brainstorm'],{input:text,encoding:'utf8'})
 assert.deepEqual(v,JSON.parse(run.stdout))
}
console.log('brainstorm',cases.length)
let timed=[[],[]]
for(let i=0;i<26;i++)for(const side of [i%2,1-i%2]){
 const x=side?next:old
 let t=performance.now()
 for(const q of briefs)x.entry.suggest(q)
 let took=performance.now()-t
 if(i>3)timed[side].push(took)
}
console.log('median ms per 47 routing calls',timed.map(a=>{a.sort((a,b)=>a-b);return (a[10]+a[11])/2}))
