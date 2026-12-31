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
 const opts={cwd,env:{PATH:process.env.PATH,HOME:base,FMP_HOME:join(base,'home'),FMP_DEV_PROGRESS:'1',FMP_PRESTART_NODE:'1',FMP_STREAM_CHECKS:'1',FMP_FAST_GROUPS:'1',FMP_OVERLAP_CHECKS:'1',
  FMP_FORCE_GIT_CLI:process.env.FMP_FORCE_GIT_CLI||'0',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},encoding:'utf8'}
 const git=(...args)=>execFileSync('git',args,opts)
 git('init','-qb','work')
 for(const name of names)write(name+'.cjs','module.exports=0')
 for(let i=0;i<68;i++)write('keep-'+i,'z'.repeat(1024))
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

for(const cause of ['permission','replacement','head','same-revision approval','symlink']){
 test('Streamed check refuses a concurrent '+cause+' change',async t=>{
  const {jobs,base,send,overlap,revision,cwd,opts,write}=await open(t,true)
  const pending=send(['group','red'],{revision,jobs})
  await overlap()
  const f=join(cwd,'keep-64')
  if(cause==='permission')fs.chmodSync(f,0o755)
  if(cause==='replacement'){
   write('new','p'.repeat(1024))
   fs.renameSync(join(cwd,'new'),f)
  }
  if(cause==='head')execFileSync('git',['-c','user.name=QA','-c','user.email=test@example.invalid','commit','--allow-empty','-qm','Other'],opts)
  if(cause==='same-revision approval'){
   const dir=join(base,'home','development-v1')
   const journal=join(dir,fs.readdirSync(dir).find(f=>f.endsWith('.json')))
   const s=JSON.parse(fs.readFileSync(journal))
   fs.writeFileSync(journal,JSON.stringify({...s,approver:'changed'}))
  }
  if(cause==='symlink'){fs.unlinkSync(f);fs.symlinkSync('keep-1',f)}
  write('../resume','ok')
  assert.equal((await pending).state,'rejected')
  const status=(await send(['status'])).result
  assert.equal(status.revision,revision)
  assert.ok(status.tasks.every(row=>row.state==='claimed'))
 })
}
test('Retried task requires a real fix and a separately released authorized test',async t=>{
 const {jobs,action,send,write}=await open(t)
 await action(['group','red'],{jobs})
 for(const k of names)write(k+'.cjs','module.exports=1')
 await action(['group','green'],{jobs:jobs.map(({id,argv})=>({id,argv}))})
 const board=(await send(['board'])).result
 await action(['review'],{id:'price',stage:'spec',token:board.active.find(k=>k.id==='price').token,by:'judge',note:'Additional check failed',pass:false})
 await action(['respond'],{id:'price',action:'accept',reason:'Restore expected behavior'})
 const run=['run','green','price','--']
 assert.equal((await send([...run,node,'other.cjs'],{revision:9})).state,'rejected')
 write('price.cjs','module.exports=1;')
 const result=await action([...run,...jobs[0].argv])
 assert.equal(result.check.exit,0)
 assert.equal(result.check.launcher,'single-use')
 assert.equal((await send(['board'])).result.active.find(k=>k.id==='shipping').state,'spec')
})
test('Streamed worktree contents agree with Git and the ordinary reader',async t=>{
 const {cwd,write}=await open(t)
 const {sessionOperation,snapshot}=await import('../skills/fmp/scripts/dev-workspace.mjs')
 const old={...process.env}
 t.after(()=>{process.env=old})
 Object.assign(process.env,{FMP_FAST_GROUPS:'1',FMP_OVERLAP_CHECKS:'1',FMP_STREAM_CHECKS:'1'})
 const compare=()=>assert.deepEqual(sessionOperation(()=>snapshot(cwd),true),snapshot(cwd))
 compare()
 write('keep-52','v'.repeat(1024))
 fs.chmodSync(join(cwd,'keep-0'),0o755)
 compare()
 fs.renameSync(join(cwd,'keep-47'),join(cwd,'another'))
 compare()
 write('another','x'.repeat(65537))
 compare()
 fs.symlinkSync('keep-1',join(cwd,'link'))
 assert.throws(()=>sessionOperation(()=>snapshot(cwd),true))
 assert.throws(()=>snapshot(cwd))
})
