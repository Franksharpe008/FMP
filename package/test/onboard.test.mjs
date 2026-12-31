import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
function setup(t){
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'fmp-business-'))
 t.after(()=>fs.rmSync(cwd,{force:true,recursive:true}))
 const put=(n,v)=>fs.writeFileSync(path.join(cwd,n),v)
 put('a.csv','SKU,"Unit, USD",Run ID,Protected,Notes\r\n001,"8,900",a1,true,private\r\n002,50,a1,false,"note\nonly"')
 put('b.csv','Price,Version,SKU\n90,a1,001\n50,a1,002')
 const call=(args=[],exit=0)=>{
  const p=spawnSync(process.execPath,[cli,'onboard','a.csv','b.csv',...args],{cwd,encoding:'utf8'})
  assert.equal(p.status,exit,p.stderr);return exit===1?p.stderr:JSON.parse(p.stdout)
 }
 return {call,put,run:(map,exit)=>{put('map.json',JSON.stringify(map));return call(['--map','map.json'],exit)}}
}
test('proposals contain headers only and require a deliberate map before checking original exports',t=>{
 const {call,put,run}=setup(t)
 const proposal=call()
 assert.equal(proposal.state,'needs-mapping')
 assert.ok(!JSON.stringify(proposal).includes('private'))
 const map=proposal.map
 assert.equal(map.expected.fields.value,null)
 run(map,1)
 map.expected.fields.value='Unit, USD'
 assert.deepEqual(run(map,2).findings,[['protected','001']])
 put('b.csv','Price,Version,SKU\n50,a1,002\n"8,900",a1,001')
 assert.equal(run(map,0).state,'clean')
 put('b.csv','Version,Price,SKU\na1,50,002\na1,"8,900",001')
 assert.match(run(map,1),/header/i)
})
test('ambiguous fields, reused columns, changed layouts and duplicate headers never auto-pass',t=>{
 const {call,put,run}=setup(t)
 put('a.csv','Value,SKU,Price,Run ID,Protected\n50,001,50,01,true')
 const {map}=call()
 assert.equal(map.expected.fields.value,null)
 map.expected.fields.value='SKU'
 run(map,1)
 put('a.csv','SKU,sku,Price,Run ID,Protected\n01,02,50,01,true')
 call([],1)
})
test('ready proposals do not count as clean and the approved map preserves all existing validation',t=>{
 const {call,put,run}=setup(t)
 put('a.csv','Revision,Amount,Order ID,Keep\na1,22,001,false')
 const {map,state}=call()
 assert.equal(state,'review-map')
 assert.deepEqual(run(map,2).findings,[['unexpected','002'],['wrong','001']])
 put('a.csv','Revision,Amount,Order ID,Keep\na1,22,001,yes')
 run(map,1)
 put('a.csv','Revision,Amount,Order ID,Keep\na1,22,001,false,extra')
 run(map,1)
})
test('offline walkthrough rejects changed evidence and preserves calling folder',t=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'fmp-zero-'))
 t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}))
 const p=spawnSync(process.execPath,[cli,'dev','checkup'],{cwd,encoding:'utf8',timeout:30000})
 assert.equal(p.status,0,p.stderr)
 const r=JSON.parse(p.stdout)
 assert.equal(r.verified,true);assert.equal(r.staleRejected,true)
 assert.equal(r.failingTestObserved,true);assert.deepEqual(fs.readdirSync(cwd),[])
})
test('a new map can be saved once without exposing row values or overwriting a file',t=>{
 const {call}=setup(t)
 assert.equal(call(['--template','review.json']).state,'needs-mapping')
 assert.match(call(['--template','review.json'],1),/exist/i)
 assert.match(call(['--map','review.json'],1),/Missing mapped/)
})
