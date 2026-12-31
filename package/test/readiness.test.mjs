import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {assessBatch,receiveBatch,routeBatch,agentState} from '../skills/fmp/scripts/readiness.mjs'
import {digest,readinessCode} from '../skills/fmp/scripts/engine.mjs'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const row=id=>{
 const work={run:'004',version:'02',artifact:'vC'}
 return {id,work,proof:{...work,expires:82,by:'Kim',author:'Ray',checks:{audit:true,build:true}},human:false,needs:[],tests:['build','audit']}
}
const create=()=>({batch:'ship',protocol:'fmp/readiness/1',revision:3,now:81,items:[row('label'),row('price'),row('manifest')]})
const destinations={recheck:'red',review:'orange',ready:'green'}
test('Blood checks exact evidence and distinguishes review from failed checks',()=>{
 for(const [key,value,reason] of [['run','4','run'],['version','2','version'],['artifact','vc','artifact'],['expires',81,'expired'],['by','Ray','reviewer'],['checks',{build:true},'checks'],['checks',{build:false,audit:true},'checks']]){
  const x=create()
  x.items[0].proof[key]=value
  x.items[0].human=true
  assert.deepEqual(assessBatch(x).results[0],{id:'label',reason,state:'recheck'})
 }
 const x=create()
 x.items[0].proof=null;x.items[2].human=true
 assert.deepEqual(assessBatch(x).results.map(r=>r.state),['recheck','ready','review'])
 assert.throws(()=>readinessCode(Array(14).fill(7)))
})
test('dependency order is irrelevant and holds transitively block later work',()=>{
 const x=create()
 x.items[0].needs=['price'];x.items[1].needs=['manifest'];x.items[2].human=true
 assert.deepEqual(assessBatch(x).results.map(r=>r.state),['recheck','recheck','review'])
 x.items.reverse()
 assert.deepEqual(assessBatch(x).results.map(r=>r.state),['review','recheck','recheck'])
 x.items[0].needs=['label']
 assert.throws(()=>assessBatch(x),/Cyclic/)
 x.items[0].needs=['unknown']
 assert.throws(()=>assessBatch(x),/unknown/)
})
test('malformed or ambiguous evidence is refused',()=>{
 for(const modify of [x=>x.items.push(row('label')),x=>x.now=-1,x=>x.items[0].proof.by='',x=>x.items[0].tests=[],x=>x.items[0].proof.checks.build=1,x=>x.items[1].work.run=4,x=>x.items[0].proof.checks.other=true,x=>x.items[0].human=0,x=>x.items[0].id='unsafe id',x=>x.items[0].permission=true,x=>x.items[0].needs=['price','price']]){
  const x=create();modify(x)
  assert.throws(()=>assessBatch(x))
 }
})
test('receiver refuses stale, modified and permission-bearing receipts',()=>{
 const current=create(),receipt=assessBatch(current)
 assert.deepEqual(receiveBatch({current,receipt}),receipt)
 for(const op of [x=>x.current.revision++,x=>x.current.batch='different',x=>x.current.items[0].proof.expires++,x=>x.receipt.results[0].reason='another',x=>x.receipt.permission=true]){
  const q=structuredClone({current,receipt});op(q);assert.throws(()=>receiveBatch(q))
 }
})
test('routing preserves correct proposals, records corrections and holds malformed proposals',()=>{
 const current=create()
 current.items[0].proof=null;current.items[1].human=true
 const ctx={current,receipt:assessBatch(current),destinations,proposal:{label:'green',price:'orange',manifest:'green'}}
 const r=routeBatch(ctx)
 assert.deepEqual(r.routes.map(z=>z.source),['corrected','confirmed','confirmed'])
 assert.deepEqual(r.routes.map(z=>z.destination),['red','orange','green'])
 assert.equal(r.permission,false);assert.equal(ctx.proposal.label,'green')
 assert.throws(()=>routeBatch({...ctx,proposal:{}}))
 assert.throws(()=>routeBatch({...ctx,destinations:{...destinations,ready:'RED'}}))
 assert.ok(routeBatch({...ctx,proposal:null}).routes.every(x=>x.source==='direct'))
})
test('model snapshot is pinned to an explicit local workspace and never contains raw evidence',t=>{
 const dir=mkdtempSync(join(tmpdir(),'fmp-blood-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const path=join(dir,'snapshot'),wire=JSON.stringify(create())
 writeFileSync(path,wire)
 const env={FMP_WORKSPACE:dir,FMP_TEAM_INPUT:path,FMP_TEAM_DIGEST:digest(wire)}
 assert.equal(agentState(dir,{}),'')
 assert.match(agentState(dir,env),/label=ready/)
 assert.doesNotMatch(agentState(dir,env),/Kim|Ray|004|vC/)
 assert.match(agentState(tmpdir(),env),/unavailable/)
 writeFileSync(path,wire+' ')
 assert.match(agentState(dir,env),/unavailable/)
})
test('one bad message cannot grant the next job permission or reuse the prior result',()=>{
 const x=create()
 const p=spawnSync(process.execPath,[cli,'team','assess','--stream'],{input:['{}',JSON.stringify(x),'invalid'].join('\n')+'\n',encoding:'utf8'})
 assert.equal(p.status,0,p.stderr)
 const [a,b,c]=p.stdout.trim().split('\n').map(l=>JSON.parse(l))
 assert.equal(a.state,'rejected');assert.deepEqual(b,assessBatch(x));assert.equal(c.state,'rejected')
})
import {strictRecord} from '../skills/fmp/scripts/strict-record.mjs'
test('duplicate proof fields fail instead of overriding a failed check',()=>{
 const wire=JSON.stringify(create()).replace('"audit":true','"audit":false,"\\u0061udit":true')
 assert.throws(()=>strictRecord(wire),/Duplicate/)
 const sample={a:{b:'"}: {:"'},b:[{b:'{\\\"'},{b:'key:'}]}
 assert.deepEqual(strictRecord(JSON.stringify(sample)),sample)
 const r=spawnSync(process.execPath,[cli,'team','assess'],{input:wire,encoding:'utf8'})
 assert.notEqual(r.status,0);assert.match(r.stderr,/Duplicate/)
})
