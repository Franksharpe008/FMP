import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {audit} from '../skills/fmp/scripts/audit.mjs'
import {refine,headroom} from '../skills/fmp/scripts/refine.mjs'
import {improve} from '../skills/fmp/scripts/improve.mjs'
import {inspire} from '../skills/fmp/scripts/creative.mjs'
import {recall} from '../skills/fmp/scripts/intent.mjs'
const run=(...argv)=>JSON.parse(execFileSync(process.execPath,['skills/fmp/scripts/fmp.mjs',...argv]))
const scope={profile:'cpu',environment:'local',project:'unit',evaluator:'exact'}
const items=[1,2,3,4].map(input=>({input,expected:input+1}))
const spec={scope,cases:items.slice(0,3),fresh:items[3],baseline:async n=>{await delay(2);return n+1}}
test('stop automatically after a verified gain beyond 10x, retaining evidence',async()=>{
 let calls=0
 const r=await refine({...spec,propose:({round,history})=>{
  calls++
  if(round===1)return {name:'wrong on reserve',run:n=>n===4?0:n+1}
  assert.equal(history.at(-1).reason,'fresh mismatch')
  assert.equal(round,2)
  return {name:'direct',run:n=>n+1}
 }})
 assert.equal(r.needsApproval,true)
 assert.equal(r.retained,'direct')
 assert.equal(r.squareTarget,r.firstGain**2)
 assert.equal(calls,2)
})
test('never claim acceleration against an invalid baseline or repeat an exhausted strategy',async()=>{
 const r=await refine({...spec,baseline:n=>n,propose:()=>({name:'repair',run:n=>n+1})})
 assert.equal(r.reason,'repeated strategy')
 assert.equal(r.retained,'repair')
 assert.equal(r.worstCaseSpeedup,null)
 assert.equal(r.minimumMet,false)
 const ac=new AbortController()
 ac.abort()
 const stopped=await refine({...spec,signal:ac.signal,propose:()=>assert.fail('cancelled')})
 assert.equal(stopped.retained,null)
 assert.equal(stopped.reason,'cancelled')
})
test('one square, fixed baseline, measured floor and no automatic authorization',()=>{
 const r=headroom({baselineMs:1500,currentMs:100,firstGain:15,minimumMs:25})
 assert.equal(r.square,225)
 assert.equal(r.approvalRequired,true)
 assert.equal(r.targets.find(t=>t.gain===225).state,'requires a different approach')
 assert.equal(r.targets.find(t=>t.gain===30).additionalFactor,2)
 assert.throws(()=>headroom({baselineMs:1,currentMs:0,firstGain:15}))
})
test('no stale reuse across studio restarts, environments, projects or evaluators',()=>{
 const p='examples/studio.json',a=run('restart',p),b=run('restart',p)
 assert.notEqual(a.attempt,b.attempt)
 for(const k of ['environment','project','evaluator']){
  const trials=[1,2].map(n=>JSON.parse(readFileSync('examples/rounds/'+n+'.json')))
  trials[0][k]='original'
  trials[1][k]='changed'
  assert.throws(()=>improve(trials),/environment/)
 }
 assert.deepEqual(inspire('Resize the document').directions,[])
})
test('email scope keeps tag and branch apart, ambiguity stays unresolved',()=>{
 const base={repo:'example/repo',workflow:'Verify',ref:'main',commit:'aaaaaaa'}
 const input={messages:[base,{...base,ref:'v1'},{subject:'What failure teaches us'},{subject:'Delivery Status Notification (Failure)'}],runs:[
  {...base,order:1,status:'failure'},
  {...base,order:2,status:'success',commit:'bbbbbbb'},
  {...base,ref:'v1',order:3,status:'failure'}
 ]}
 assert.deepEqual(audit(input).mail.map(r=>r.category),['later success on same ref','latest failure on same ref','other','delivery failure'])
 input.runs.push({...base,commit:'aaaaaaa8',order:4,status:'success'})
 assert.equal(audit(input).mail[0].category,'unverified alert')
})
test('keep partial scans visible and preserve ordering',()=>{
 const paths=['examples/forge','skills/fmp']
 assert.deepEqual(run('scan-many',...paths),paths.map(p=>run('scan',p)))
 assert.throws(()=>audit({repositories:[{name:'a'},{name:'A'}]}))
})
test('limited intent rules suppress wrong domain and wrong model',()=>{
 const m={id:'silent',tags:['orbit','export'],lesson:'Only a silent export of this clip.',eligible:true,profile:'default'}
 assert.equal(recall('Export Orbit sales data',[m]),null)
 assert.equal(recall('Export Orbit with narration',[m]),null)
 assert.equal(recall('Encode the Orbit demo without sound',[m]),m)
 assert.equal(recall('Export silent Orbit clip',[m],'other'),null)
})
