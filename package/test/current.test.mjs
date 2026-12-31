import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {current,freshness,sourceURL} from '../skills/fmp/scripts/current.mjs'
const response=(version,code=200)=>new Response(code===304?null:JSON.stringify({tag_name:version,body:'untrusted release body'}),{status:code,headers:{etag:'"v2"'}})
function fixture(t){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fmp-watch-'))
 const root=path.join(tmp,'repo');fs.mkdirSync(root)
 const before=process.env.FMP_HOME;process.env.FMP_HOME=path.join(tmp,'private')
 t.after(()=>{if(before)process.env.FMP_HOME=before;else delete process.env.FMP_HOME;fs.rmSync(tmp,{force:true,recursive:true})})
 let n=0,clock=Date.now(),version='v2'
 const network=async (url,opts)=>{n++;assert.equal(opts.redirect,'error');if(version==='fail')throw Error('private');return response(version,opts.headers['If-None-Match']&&version==='cache'?304:200)}
 // Simulated clock for the promotion unit test only. Equal durations permit a correct repair.
 let simulated=0
 const go=(args,x={})=>current(args,x,root,{fetch:network,now:()=>clock,timer:()=>++simulated})
 const watch=()=>go(['watch','example'],{revision:0,kind:'github-release',name:'example/project',baseline:'v1',hours:1})
 return {root,go,watch,hits:()=>n,tick(){clock+=3600e3+1},version:v=>version=v}
}
test('checks are opt-in, cached, conditional and fail closed when the source is unreachable',async t=>{
 const f=fixture(t);assert.equal(freshness(f.root),'');await f.watch()
 assert.equal(f.hits(),0);assert.match(freshness(f.root),/due/)
 let r=await f.go(['refresh']);assert.equal(r.sources[0].status,'candidate')
 assert.equal(r.sources[0].baseline,'v1');assert.ok(!JSON.stringify(r).includes('untrusted'))
 await f.go(['refresh']);assert.equal(f.hits(),1)
 f.tick();f.version('cache');r=await f.go(['refresh']);assert.equal(r.sources[0].seen,'v2')
 f.tick();f.version('fail');r=await f.go(['refresh']);assert.equal(r.sources[0].status,'unknown')
 assert.equal(r.sources[0].baseline,'v1')
})
test('only public metadata endpoints are allowed',()=>{
 for(const name of ['http://127.0.0.1','../secret','org/project?token=x','org/..','org/repo#x'])assert.throws(()=>sourceURL('github-release',name))
 assert.throws(()=>sourceURL('url','http://localhost'))
 assert.match(sourceURL('github-head','obra/superpowers'),/commits/)
 assert.match(sourceURL('npm','@scope/name'),/registry.npmjs.org/)
 assert.match(sourceURL('pypi','openpyxl'),/pypi.org/)
})
test('a candidate must earn a verified gain on the registered inputs before selection',async t=>{
 const f=fixture(t);await f.watch();await f.go(['refresh'])
 const run=async(args,o={})=>f.go(args,{revision:(await f.go(['status'])).revision,...o})
 const roster=[1,2,3,4].map(i=>({id:'c'+i,input:i,expected:i*i,reserved:i===4}))
 await run(['plan','example'],{roster,repeats:3})
 const adapter=path.join(f.root,'test.cjs')
 const write=src=>fs.writeFileSync(adapter,"const {input,version}=JSON.parse(require('node:fs').readFileSync(0));"+src)
 const trial=()=>run(['compare','example','--',process.execPath,adapter])
 write("console.log(JSON.stringify(version==='v2'&&input===4?0:input*input))")
 let r=await trial();assert.equal(r.report.state,'review')
 await assert.rejects(()=>run(['select','example','--',process.execPath,adapter],{version:'v2',by:'tester'}),/evidence/i)
 write("console.log(JSON.stringify(version==='v2'?input*input:0))")
 r=await trial();assert.equal(r.report.wins,12);assert.equal(r.sources[0].baseline,'v1')
 const saved=fs.readFileSync(adapter)
 write("console.log('0')")
 await assert.rejects(()=>run(['select','example','--',process.execPath,adapter],{version:'v2',by:'tester'}),/changed/i)
 fs.writeFileSync(adapter,saved)
 r=await run(['select','example','--',process.execPath,adapter],{version:'v2',by:'tester'});assert.equal(r.sources[0].baseline,'v2')
 r=await run(['rollback','example']);assert.equal(r.sources[0].baseline,'v1')
 await assert.rejects(()=>run(['select','example','--',process.execPath,adapter],{version:'v2',by:'tester'}),/evidence/i)
})
test('entry refresh checks at most one watch, skips fresh data and backs off on failures',async t=>{
 const f=fixture(t);await f.watch()
 await f.go(['watch','other'],{revision:1,kind:'pypi',name:'openpyxl',baseline:'3.1.3'})
 let n=0
 const entry=()=>current(['refresh'],{},f.root,{entry:true,now:Date.now,fetch:async()=>{n++;throw Error('offline')}})
 await entry();assert.equal(n,1)
 await entry();assert.equal(n,2)
 await entry();assert.equal(n,2)
 assert.equal((await f.go(['status'])).sources[0].status,'unknown')
})
test('new release invalidates a previously registered test plan',async t=>{
 const f=fixture(t);await f.watch();await f.go(['refresh'])
 const roster=[1,2,3,4].map(i=>({id:'c'+i,input:i,expected:i*i,reserved:i===4}))
 await f.go(['plan','example'],{revision:2,roster,repeats:3})
 f.tick();f.version('v3')
 const r=await f.go(['refresh']);assert.equal(r.sources[0].planned,undefined)
 await assert.rejects(()=>f.go(['compare','example','--','test','test'],{revision:r.revision}),/Register/i)
})
