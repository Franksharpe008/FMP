// Frank Sharpe · MIT · Real child processes with deterministic interruption points.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {setTimeout as wait} from 'node:timers/promises'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const node=process.execPath
const names=['price','shipping']
async function open(t,paused=false){
 const base=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'fmp-overlap-')))
 const cwd=join(base,'repo')
 fs.mkdirSync(cwd)
 const write=(file,data)=>fs.writeFileSync(join(cwd,file),data)
 const opts={cwd,env:{PATH:process.env.PATH,HOME:base,FMP_HOME:join(base,'home'),FMP_DEV_PROGRESS:'1',FMP_PRESTART_NODE:'1',FMP_FAST_GROUPS:'1',FMP_OVERLAP_CHECKS:'1',
  FMP_FORCE_GIT_CLI:process.env.FMP_FORCE_GIT_CLI||'0',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},encoding:'utf8'}
 const git=(...args)=>execFileSync('git',args,opts)
 git('init','-qb','work')
 for(const name of names)write(name+'.cjs','module.exports=0')
 git('add','.')
 git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','-qm','fixture')
 const baseline=[node,'--version']
 const readOnly=names.map(k=>[node,k+'-test.cjs'])
 const jobs=names.map((id,i)=>({id,argv:readOnly[i],signal:id+' failure'}))
 const policy={commands:[baseline,...readOnly],readOnly,parallel:2}
 const proc=spawn(node,[cli,'dev','session',JSON.stringify(policy)],opts)
 t.after(()=>{proc.stdin.end();proc.kill();fs.rmSync(base,{recursive:true,force:true})})
 const stdout=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
 const progress=[]
 createInterface({input:proc.stderr}).on('line',v=>{if(v.startsWith('{'))progress.push(JSON.parse(v))})
 async function send(args,input={}){
  proc.stdin.write(JSON.stringify({args,input})+'\n')
  const row=await stdout.next()
  assert.ok(!row.done)
  return JSON.parse(row.value)
 }
 let revision=0
 async function action(args,payload){
  const x=await send(args,{revision,...payload})
  assert.equal(x.state,'recorded',args.join(' '))
  assert.equal(x.result.revision,++revision)
  return x.result
 }
 await action(['design'],{team:true,scope:'project',goal:'Test two tasks',alternatives:['Repair','Replace'],choice:0,accept:['Keep zeros']})
 await action(['plan'],{tasks:names.map(id=>({id,outcome:'Fix rule',files:[id+'.cjs'],tests:[id+'-test.cjs'],check:'Uses approved value',resources:[id]}))})
 await action(['approve'],{by:'owner'})
 await action(['run','baseline','--',...baseline])
 await action(['dispatch'],{assignments:names.map(id=>({id,by:'owner-'+id}))})
 for(const k of names){
  const gate=paused?"const fs=require('node:fs');fs.writeFileSync('../started-"+k+"','');const until=Date.now()+8000;while(!fs.existsSync('../resume')){if(Date.now()>until)process.exit(2);Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5)};":""
  write(k+'-test.cjs',gate+"require('node:assert/strict').equal(require('./"+k+".cjs'),1,'"+k+" failure')")
 }
 async function overlap(){
  for(let i=0;i<300;i++){
   if(names.every(k=>fs.existsSync(join(base,'started-'+k))))return
   await wait(10)
  }
  assert.fail('Both workers must start before release')
 }
 return {base,cwd,opts,action,write,jobs,send,progress,overlap,revision}
}
for(const cause of ['replacement','mode','symlink']){
 test('Session review checks current '+cause+' even immediately after green',async t=>{
  const {action,jobs,write,cwd,send}=await open(t)
  await action(['group','red'],{jobs})
  for(const k of names)write(k+'.cjs','module.exports=1')
  await action(['group','green'],{jobs:jobs.map(({id,argv})=>({id,argv}))})
  const board=(await send(['board'])).result
  const request={revision:7,stage:'spec',by:'judge',note:'Checked',token:board.active.find(t=>t.id==='price').token,id:'price',pass:true}
  const path=join(cwd,'price.cjs'),m=fs.statSync(path).mode
  if(cause==='replacement'){
   write('new.cjs','module.exports=2')
   fs.renameSync(join(cwd,'new.cjs'),path)
  }else if(cause==='mode')fs.chmodSync(path,0o755)
  else {fs.unlinkSync(path);fs.symlinkSync('shipping.cjs',path)}
  assert.equal((await send(['review'],request)).state,'rejected')
  assert.equal((await send(['board'])).result.revision,7)
  fs.unlinkSync(path);write('price.cjs','module.exports=1');fs.chmodSync(path,m)
  await action(['review'],request)
 })
}
for(const cause of ['new file','same-revision approval','replaced file','stop']){
 test('Pipelined checks reject '+cause+' during a live group',async t=>{
  const {base,cwd,opts,write,send,overlap,revision,jobs}=await open(t,true)
  const run=send(['group','red'],{revision,jobs})
  await overlap()
  if(cause==='new file')write('unexpected.cjs','void 0')
  else if(cause==='same-revision approval'){
   const d=join(base,'home','development-v1')
   const file=join(d,fs.readdirSync(d).find(name=>name.endsWith('.json')))
   const s=JSON.parse(fs.readFileSync(file))
   s.approver='another'
   fs.writeFileSync(file,JSON.stringify(s))
  }else if(cause==='stop')execFileSync(node,[cli,'dev','park'],{...opts,input:JSON.stringify({revision,reason:'Cancelled'})})
  else {write('new.cjs','module.exports=2');fs.renameSync(join(cwd,'new.cjs'),join(cwd,'price.cjs'))}
  write('../resume','ok')
  assert.equal((await run).state,'rejected')
  const state=(await send(['status'])).result
  assert.equal(state.revision,revision+Number(cause==='stop'))
  assert.ok(state.tasks.every(t=>t.state==='claimed'))
 })
}
test('A group can hand off to a single approved check without reusing a process',async t=>{
 const {action,write,jobs,send}=await open(t)
 await action(['group','red'],{jobs})
 for(const {id,argv} of jobs){
  write(id+'.cjs','module.exports=1')
  const r=await action(['run','green',id,'--',...argv])
  assert.equal(r.check.exit,0)
 }
 assert.deepEqual((await send(['board'])).result.active.map(x=>x.state),['spec','spec'])
})
