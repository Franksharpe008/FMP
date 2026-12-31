import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {exchange,verify} from '../skills/fmp/scripts/exchange.mjs'
import {createLive} from '../skills/fmp/scripts/live.mjs'
import {creativeContext} from '../skills/fmp/scripts/creative.mjs'
const packet=task=>({protocol:'fmp/1',id:'orders',revision:'007',task:{goal:'Review the current delivery',...task}})
const delivery=()=>packet({batch:{expected:[{id:'001',run:'a',value:'01',keep:true}],returned:[{id:'001',run:'a',value:'01'}]}})
const idea={id:'v',idea:'vintage bent spoons',mechanism:'tiny falling lights',structure:'spiral motion'}
const prior={id:'n',idea:'marble engines',mechanism:'wind blows',structure:'street panorama'}
const artwork=more=>packet({concepts:{brief:'Build a new poster',references:[prior],directions:[{...idea,fitsBrief:true}],...more}})
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
function send(input,...args){
 const r=spawnSync(process.execPath,[cli,'exchange',...args],{input:JSON.stringify(input),encoding:'utf8'})
 return {code:r.status,result:r.stdout&&JSON.parse(r.stdout)}
}
test('verified current receipt works across fresh CLI calls without key order dependence',()=>{
 const request=delivery()
 const {code,result:receipt}=send(request)
 assert.equal(code,0)
 assert.equal(receipt.action,'accept_check')
 assert.equal(send({request:Object.fromEntries(Object.entries(request).reverse()),receipt},'--verify').result.matched,true)
 request.revision='7'
 assert.equal(send({request,receipt},'--verify').code,1)
})
test('blocked receipt remains blocked on replay, edits cannot bless it',()=>{
 const request=delivery()
 request.task.batch.returned[0].value='1'
 const {code,result:receipt}=send(request)
 assert.equal(code,2)
 assert.equal(receipt.action,'resolve')
 assert.deepEqual(receipt.report.result.batch.findings,[['protected','001']])
 assert.equal(send({request,receipt},'--verify').code,2)
 assert.throws(()=>verify({request,receipt:{...receipt,action:'accept_check'}}))
 delete receipt.report
 assert.throws(()=>verify({request,receipt}))
})
test('the host binds task identity, revision and current content even when outcome is unchanged',()=>{
 const request=delivery(),receipt=exchange(request)
 for(const x of [{id:'Orders'},{revision:'7'},{task:{...request.task,goal:'Same result, new content'}}])
  assert.throws(()=>verify({request:{...request,...x},receipt}))
})
test('unknown, unbounded or malformed requests never pass',()=>{
 for(const bad of [{protocol:'fmp/2'},{revision:7},{revision:''},{id:'x\n'},{task:null},{execute:true},{task:{...delivery().task,previous:null}}])assert.throws(()=>exchange({...delivery(),...bad}))
 const request=delivery()
 request.task.batch.expected.push(request.task.batch.expected[0])
 assert.throws(()=>exchange(request))
 assert.throws(()=>verify({request:delivery()}))
 assert.throws(()=>exchange(packet({work:{input:{forecast:{}}}})))
})
test('creative review never silently clears a hold in live or single checks',()=>{
 for(const input of [{references:[]},{directions:[idea]},{locked:['idea'],required:{idea:'original ivory cathedral'}},{locked:['idea','structure'],required:idea}]){
  const request=artwork(input),receipt=exchange(request)
  assert.equal(receipt.action,'resolve')
  assert.equal(receipt.report.state,'review')
  const result=JSON.parse(createLive()(JSON.stringify({revision:null,jobs:[{id:'a',request:request.task}]})))
  assert.deepEqual(result.batch.review,['a'])
 }
})
test('creative choices need a person even with clean comparison results',()=>{
 const request=artwork({}),receipt=exchange(request)
 assert.equal(receipt.action,'human_review')
 assert.equal(verify({request,receipt}).action,'human_review')
 assert.equal(exchange(artwork({directions:[{...prior,id:'x',fitsBrief:true}]})).action,'resolve')
})
test('narrow edits preserve direction and next step',()=>{
 for(const brief of ['Leave the layout untouched.','Change only the date on a poster.','Only replace the headline.','Keep the colors intact.','Do not alter the logo.']){
  const {report}=exchange(packet({brief}))
  assert.equal(report.result.inspiration.scope,'preserve')
  assert.equal(creativeContext(brief),'')
  assert.match(report.next,/protected details/)
 }
 assert.equal(exchange(packet({brief:'Design a poster to change the world.'})).report.result.inspiration.directions.length,3)
})
test('batch digest matches reference, independent of input key order',async()=>{
 const {stableJSON,digest}=await import('../skills/fmp/scripts/engine.mjs')
 const req=delivery()
 req.task.batch.expected[0].value='🪁\n007'
 assert.equal(exchange(req).requestDigest,digest(stableJSON(req)))
 req.task.batch.returned[0].phantom=true
 assert.throws(()=>exchange(req))
})
test('a malformed record in a stream cannot authorize the next job',()=>{
 const task=delivery()
 const p=spawnSync(process.execPath,[cli,'exchange','--stream'],{input:'{}\n'+JSON.stringify(task)+'\n',encoding:'utf8'})
 assert.equal(p.status,0)
 const [bad,ok]=p.stdout.trim().split('\n').map(x=>JSON.parse(x))
 assert.equal(bad.state,'rejected')
 assert.equal(bad.action,undefined)
 assert.equal(verify({request:task,receipt:ok}).action,'accept_check')
})
test('host destination policy is separate from proposed actions',async()=>{
 const {route}=await import('../skills/fmp/scripts/exchange.mjs')
 const destinations={accept_check:'completed',reject:'refresh',human_review:'art',resolve:'repair'}
 for(const [req,want] of [[delivery(),'completed'],[artwork({}),'art'],[artwork({references:[]}),'repair']]){
  const receipt=exchange(req), input={request:req,receipt,destinations}
  assert.equal(route(input).destination,want)
  const stale=route({...input,request:{...req,revision:'9'}})
  assert.deepEqual(stale,{protocol:'fmp/1',matched:false,action:'reject',destination:'refresh'})
  assert.equal(route({...input,receipt:{...receipt,destination:'completed'}}).action,'reject')
  assert.throws(()=>route({...input,destinations:{...destinations,reject:'Completed'}}))
  assert.throws(()=>route({...input,destinations:{...destinations,reject:'not a label'}}))
 }
})
test('route is usable at the agent entry point, combined with stream and separate from verify',()=>{
 const request=delivery(),receipt=exchange(request),destinations={accept_check:'A',resolve:'B',human_review:'C',reject:'D'}
 const input={request,receipt,destinations}
 assert.equal(send(input,'--route').result.destination,'A')
 assert.equal(send(input,'--route','--verify').code,1)
 const p=spawnSync(process.execPath,[cli,'exchange','--stream','--route'],{input:JSON.stringify(input)+'\n',encoding:'utf8'})
 assert.equal(p.status,0)
 assert.equal(JSON.parse(p.stdout).destination,'A')
})
