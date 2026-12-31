import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
function project(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fmp-dev-')),root=path.join(dir,'project')
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 fs.mkdirSync(root)
 const env={...process.env,FMP_HOME:path.join(dir,'memory'),FMP_PERSON:'tester',FMP_PROFILE:'writer',FMP_PROJECT:'test',GIT_CONFIG_GLOBAL:os.devNull,GIT_CONFIG_NOSYSTEM:'1'}
 const git=(...a)=>{const p=spawnSync('git',a,{cwd:root,env,encoding:'utf8'});assert.equal(p.status,0,p.stderr);return p.stdout.trim()}
 const write=(file,body)=>fs.writeFileSync(path.join(root,file),body)
 git('init','-q');write('sum.cjs','module.exports=(a,b)=>a-b');write('legacy.cjs',"require('node:assert').equal(require('./sum.cjs')(1,0),1)")
 git('add','-A');git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','base')
 function call(a,input,opt={}){
  const p=spawnSync(process.execPath,[cli,...(opt.raw?[]:['dev']),...a],{cwd:root,encoding:'utf8',input:JSON.stringify(input),env:{...env,...opt.env},timeout:10000})
  if(opt.fail){assert.notEqual(p.status,0);assert.match(p.stderr,opt.fail);return}
  assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout)
 }
 const status=()=>call(['status'])
 const event=(action,x={},opt={})=>call([action],{revision:status().revision,...x},opt)
 const run=(phase,id,command,extra={},opt={})=>call(['run',phase,...(id?[id]:[]),'--',process.execPath,...command],{revision:status().revision,...extra},opt)
 const spec={goal:'Add two numbers',accept:['Preserve positive and zero sums'],alternatives:['Repair arithmetic','Replace the module'],choice:0,scope:'small'}
 const job={id:'add',outcome:'Add both parameters',files:['sum.cjs'],tests:['addition.cjs'],depends:[],check:'Two positive arguments',resources:['calculator']}
 function plan(){
  call(['design'],{revision:0,...spec})
  event('plan',{tasks:[job]})
  event('approve',{by:'owner'})
  run('baseline',null,['legacy.cjs'])
 }
 function green(){
  plan()
  write('addition.cjs',"require('node:assert').equal(require('./sum.cjs')(1,2),3,'addition mismatch')")
  run('red','add',['addition.cjs'],{signal:'addition mismatch'})
  write('sum.cjs','module.exports=(a,b)=>a+b')
  run('green','add',['addition.cjs'])
 }
 const review=(stage,pass=true)=>event('review',{id:'add',stage,by:'reviewer',pass,note:pass?'Checked arithmetic and unchanged caller':'Need a regression test'})
 return {dir,root,env,git,write,call,status,event,run,spec,job,plan,green,review}
}
test('all fifteen reference skills are accessible as data without launching an external hook',t=>{
 const p=project(t),lib=p.call(['catalog'])
 assert.equal(lib.skills.length,15)
 assert.equal(lib.version,'7.1.0')
 for(const s of lib.skills)assert.ok(p.call(['guide',s]).text.length>100)
 p.call(['guide','../LICENSE'],null,{fail:/unknown/i})
 assert.equal(p.status().phase,'idle')
})
test('development entry stays off before opt-in, resumes across models and rejects stale writers',t=>{
 const p=project(t)
 assert.doesNotMatch(p.call(['start'],'help',{raw:true}).context,/FMP development/)
 p.call(['design'],{revision:0,...p.spec})
 const next=p.call(['start'],'continue',{raw:true,env:{FMP_PROFILE:'peer'}})
 assert.match(next.context,/FMP development/)
 p.call(['plan'],{revision:0,tasks:[p.job]},{fail:/stale/i})
 assert.equal(p.call(['status'],null,{env:{FMP_PERSON:'different'}}).phase,'idle')
 assert.equal(p.call(['status'],null,{env:{FMP_PROJECT:'another'}}).phase,'idle')
})
test('isolated start makes a new git worktree without altering the original',t=>{
 const p=project(t);const before=p.git('rev-parse','HEAD')
 const r=p.call(['isolate','trial'])
 assert.equal(p.git('rev-parse','HEAD'),before)
 assert.ok(fs.existsSync(path.join(r.path,'sum.cjs')))
 assert.equal(p.git('status','--porcelain'),'')
 p.call(['isolate','trial'],null,{fail:/exists|failed/i})
})
test('new branch workflow runs red and green, two reviews and the original full suite before completion',t=>{
 const p=project(t);p.green()
 assert.equal(p.status().tasks[0].state,'spec')
 p.review('spec');p.review('quality')
 assert.equal(p.status().phase,'verify')
 p.run('verify',null,['legacy.cjs'])
 assert.equal(p.status().phase,'finish')
 p.event('finish',{decision:'keep'})
 assert.equal(p.status().phase,'closed')
 p.write('sum.cjs','module.exports=()=>0')
 assert.equal(p.status().phase,'stale')
})
test('different checks, unexpected failures, changed tests and stale review cannot pass',t=>{
 const p=project(t);p.plan()
 p.write('addition.cjs',"throw Error('missing feature')")
 p.run('red','add',['addition.cjs'],{signal:'wrong marker'},{fail:/signal|expected/i})
 p.run('red','add',['addition.cjs'],{signal:'missing feature'})
 p.write('sum.cjs','module.exports=()=>3')
 p.run('green','add',['legacy.cjs'],{},{fail:/same|command/i})
 p.write('addition.cjs','')
 p.run('green','add',['addition.cjs'],{},{fail:/test/i})
})
test('feedback blocks the next step and requires a checked revision',t=>{
 const p=project(t);p.green();p.review('spec',false)
 assert.equal(p.status().tasks[0].state,'fix')
 p.event('respond',{id:'add',action:'accept',reason:'Narrow the arithmetic test'})
 p.write('sum.cjs','module.exports=(a,b)=>a + b')
 p.run('green','add',['addition.cjs'])
 p.review('spec');p.review('quality')
 p.write('new-file','unreviewed')
 p.run('verify',null,['legacy.cjs'],{},{fail:/changed|unplanned|stale/i})
})
test('independent work can be handed off while conflicting paths and dependencies wait',t=>{
 const p=project(t)
 p.call(['design'],{revision:0,...p.spec})
 p.event('plan',{tasks:[p.job,{...p.job,id:'docs',files:['guide.md'],tests:['docs.cjs'],resources:[]},{...p.job,id:'more',files:['more.js'],tests:['more.cjs'],depends:['add']}]})
 p.event('approve',{by:'owner'});p.run('baseline',null,['legacy.cjs'])
 assert.deepEqual(p.status().ready,['add','docs'])
 const packet=p.call(['packet','docs'])
 assert.equal(packet.task.id,'docs')
 p.call(['packet','more'],null,{fail:/ready/i})
 assert.equal(p.call(['diagnose']).phase,'build')
})
test('receiver verifies the actual tree and invalidates altered receipts and edits',t=>{
 const p=project(t);p.green()
 p.review('spec');p.review('quality');p.run('verify',null,['legacy.cjs'])
 const handoff=p.call(['handoff'])
 assert.equal(p.call(['verify-handoff'],handoff,{env:{FMP_PROFILE:'next-agent'}}).matched,true)
 p.call(['verify-handoff'],{...handoff,tree:'wrong'},{fail:/mismatch/i})
 p.write('sum.cjs','module.exports=()=>-1')
 p.call(['verify-handoff'],handoff,{fail:/stale/i})
})
test('failed repair persists and requires diagnosis, then re-evaluation and an independent reviewer',t=>{
 const p=project(t);p.plan()
 p.event('claim',{id:'add',by:'builder'})
 p.write('addition.cjs',"require('node:assert').equal(require('./sum.cjs')(1,2),3,'not a sum')")
 p.run('red','add',['addition.cjs'],{signal:'not a sum'})
 p.write('sum.cjs','module.exports=()=>-1')
 const r=spawnSync(process.execPath,[cli,'dev','run','green','add','--',process.execPath,'addition.cjs'],{cwd:p.root,encoding:'utf8',env:p.env,input:JSON.stringify({revision:p.status().revision})})
 assert.equal(r.status,2)
 assert.equal(p.status().tasks[0].state,'diagnose')
 p.event('debug',{id:'add',reproduction:'1 plus 2 returned -1',cause:'constant result',experiment:'replace constant with sum'})
 p.write('sum.cjs','module.exports=(a,b)=>a+b')
 p.run('green','add',['addition.cjs'])
 p.event('review',{id:'add',stage:'spec',by:'builder',pass:true,note:'ok'},{fail:/different reviewer/i})
 p.review('spec');p.review('quality')
 assert.equal(p.call(['diagnose']).testsFailed,1)
})
