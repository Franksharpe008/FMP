import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {shop,verifyShop} from '../skills/fmp/scripts/shop.mjs'
const base={protocol:'fmp/shop/1',id:'job-42',revision:2,jobs:[[[0,3],[1,1]],[[1,3],[0,1]]],proposal:null}
const read=(request,receipt)=>verifyShop({request,receipt})
test('multi-stage shop finds a verifiable tight lower bound',()=>{
 const r=shop(base)
 assert.equal(r.span,4);assert.equal(r.provedOptimal,true);assert.equal(r.permission,false)
 assert.equal(read(base,r).verified,true)
})
test('a feasible incumbent survives a tie unchanged',()=>{
 const proposal=shop(base).plan,r=shop({...base,proposal})
 assert.deepEqual(r.plan,proposal);assert.equal(r.source,'preserved')
})
test('strict improvement on avoidable idle time',()=>{
 const r=shop({...base,proposal:[[5,8],[5,8]]})
 assert.equal(r.original,9);assert.equal(r.span,4);assert.equal(r.source,'refined')
})
test('no silently ignored constraints or malformed job entries',()=>{
 for(const partial of [{windows:[]},{id:''},{revision:-1},{jobs:[]},{jobs:[[[0,2],[0,3]]]},{jobs:[[[0,1.5]]]},{jobs:[[[0,-1]]]},{jobs:[[[0,1]],[]]},{jobs:[[[0,3000000000]]]},{jobs:Array(65).fill([[0,1]])}]){
   assert.throws(()=>shop({...base,...partial}))
 }
})
test('reject conflicts and missing measurements in a submitted plan',()=>{
 for(const proposal of [[[0,1],[0,3]],[[0,4],[4,7]],[[0,3],[0,3.5]],[[0,3],[0]],[[0,3],[0,1e10]],[[0,3],['0',3]],[]]){
   assert.throws(()=>shop({...base,proposal}))
 }
})
test('current request alone determines the recheck',()=>{
 const r=shop(base)
 for(const change of [{id:'other'},{revision:3},{jobs:base.jobs.slice().reverse()},{proposal:r.plan}])assert.throws(()=>read({...base,...change},r))
 for(const change of [{permission:true},{span:2},{source:'anything'},{plan:[[0,0],[0,0]]},{extra:0},{requestDigest:'stale'}])assert.throws(()=>read(base,{...r,...change}))
})
test('ordered zero-duration milestones are checked, including machine occupancy',()=>{
 const job={...base,jobs:[[[0,4]],[[0,0]]]}
 assert.throws(()=>shop({...job,proposal:[[0],[1]]}))
 assert.equal(shop({...job,proposal:[[0],[4]]}).span,4)
 assert.equal(shop({...base,jobs:[[[0,0]]]}).span,0)
})
test('clean CLI receiver rejects stale work',()=>{
 const cmd=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
 const call=(x,...args)=>spawnSync(process.execPath,[cmd,'shop',...args],{encoding:'utf8',input:JSON.stringify(x)})
 const producer=call(base);assert.equal(producer.status,0)
 const receipt=JSON.parse(producer.stdout)
 assert.equal(call({request:base,receipt},'--verify').status,0)
 assert.notEqual(call({request:{...base,revision:4},receipt},'--verify').status,0)
})

import {reviseShop,verifyRevision} from '../skills/fmp/scripts/shop.mjs'
const changed={protocol:'fmp/shop-revision/1',id:base.id,revision:3,started:false,
  jobs:[[[0,6],[1,1]],[[1,3],[0,2]]],baseline:{id:base.id,revision:2,jobs:base.jobs,plan:shop(base).plan}}
test('a new duration invalidates the old starts, new starts work and carry no permissions',()=>{
 const r=reviseShop(changed)
 assert.equal(r.previousSpan,4);assert.equal(r.retimedSpan,8);assert.equal(r.span,8)
 assert.equal(verifyRevision({request:changed,receipt:r}).permission,false)
 assert.throws(()=>verifyRevision({request:changed,receipt:{...r,plan:changed.baseline.plan}}))
})
test('stop on changed machine order, missing trust context or partially executed orders',()=>{
 for(const change of [{started:true},{started:null},{revision:1},{id:'other'},{jobs:base.jobs.slice().reverse()},{baseline:null},{baseline:{...changed.baseline,plan:[[0,2],[0,3]]}},{lockedJobs:[1]}]){
   assert.throws(()=>reviseShop({...changed,...change}))
 }
})
test('even equal finish times require current evidence',()=>{
 const r=reviseShop(changed)
 for(const replacement of [{revision:5},{baseline:{...changed.baseline,revision:0}},{jobs:[[[0,6],[1,1]],[[1,2],[0,2]]]}]){
   assert.throws(()=>verifyRevision({request:{...changed,...replacement},receipt:r}))
 }
})
test('a milestone becoming work preserves original machine order',()=>{
 const current={...changed,baseline:{...changed.baseline,jobs:[[[0,3]],[[0,0]]],plan:[[0],[0]]},jobs:[[[0,1]],[[0,2]]]}
 assert.deepEqual(reviseShop(current).plan,[[2],[0]])
})
test('revision CLI rechecks changed work in a fresh process and denies tampered evidence',()=>{
 const path=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
 const run=(arg,v)=>spawnSync(process.execPath,[path,'shop',arg],{input:JSON.stringify(v),encoding:'utf8'})
 const receipt=JSON.parse(run('--revise',changed).stdout)
 assert.equal(run('--verify-revision',{request:changed,receipt}).status,0)
 assert.notEqual(run('--verify-revision',{request:changed,receipt:{...receipt,permission:true}}).status,0)
})

import {reviewShop,verifyReview} from '../skills/fmp/scripts/shop.mjs'
test('review keeps a strong alternative on ties and shows completion times for each choice',()=>{
 const alternative=reviseShop(changed).plan
 const request={request:changed,alternative},receipt=reviewShop(request)
 assert.equal(receipt.source,'alternative')
 assert.deepEqual(receipt.plan,alternative);assert.equal(receipt.permission,false)
 assert.equal(verifyReview({request,receipt}).verified,true)
 assert.throws(()=>verifyReview({request:{...request,alternative:null},receipt}))
 assert.throws(()=>verifyReview({request,receipt:{...receipt,comparisons:{}}}))
 assert.throws(()=>verifyReview({request,receipt:{...receipt,permission:true}}))
})
test('review does not conceal an invalid alternative or assume a missing plan',()=>{
 assert.throws(()=>reviewShop({request:changed,alternative:[[0,0],[1,2]]}))
 assert.throws(()=>reviewShop({request:changed}))
 assert.equal(reviewShop({request:changed,alternative:null}).span,8)
 const receipt=reviewShop({request:changed,alternative:[[4,10],[4,10]]})
 assert.equal(receipt.span,8);assert.equal(receipt.comparisons.alternative,12)
})
test('the CLI receiver detects a changed alternative',()=>{
 const path=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
 const run=(arg,v)=>spawnSync(process.execPath,[path,'shop',arg],{input:JSON.stringify(v),encoding:'utf8'})
 const request={request:changed,alternative:null}
 const receipt=JSON.parse(run('--review',request).stdout)
 assert.equal(run('--verify-review',{request,receipt}).status,0)
 assert.notEqual(run('--verify-review',{request:{...request,alternative:receipt.plan},receipt}).status,0)
})
