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
 const opts={cwd,env:{PATH:process.env.PATH,HOME:base,FMP_HOME:join(base,'home'),FMP_DEV_PROGRESS:'1',FMP_PRESTART_NODE:'1',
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
 return {opts,action,write,jobs,send,progress,overlap,revision}
}
test('Early start · An opt-in group rejects unexpected jobs and stores each actual result once',async t=>{
 const {send,write,jobs,action,progress,revision}=await open(t)
 for(const batch of [[jobs[0],jobs[0]],[jobs[0],{...jobs[1],argv:[node,'--version']}],[jobs[0],{...jobs[1],signal:'not the requested failure'}]]){
  const r=await send(['group','red'],{revision,jobs:batch})
  assert.equal(r.state,'rejected')
  assert.equal((await send(['board'])).result.revision,revision)
 }
 const red=await action(['group','red'],{jobs})
 assert.deepEqual(red.checks.map(x=>x.proof.exit),[1,1])
 for(const k of names)write(k+'.cjs','module.exports=1')
 const green=await action(['group','green'],{jobs:jobs.map(({id,argv})=>({id,argv}))})
 assert.deepEqual(green.checks.map(x=>x.proof.exit),[0,0])
 assert.equal(green.permission,false)
 assert.deepEqual((await send(['board'])).result.active.map(t=>t.state),['spec','spec'])
 assert.ok(progress.every(p=>p.provisional&&!p.permission))
 assert.deepEqual(progress.filter(p=>p.phase==='green').map(p=>p.observed),[0,1,2])
})
test('Early start · Failed check in a valid group never becomes an approval',async t=>{
 const {send,jobs,write,action}=await open(t)
 const observed=await action(['group','red'],{jobs})
 assert.ok(observed.checks.every(r=>r.proof.launcher==='single-use'))
 write('price.cjs','module.exports=1')
 write('shipping.cjs','module.exports=2')
 const r=await send(['group','green'],{revision:6,jobs:jobs.map(({id,argv})=>({id,argv}))})
 assert.equal(r.state,'failed')
 assert.deepEqual(r.result.checks.map(x=>x.proof.exit),[0,1])
 assert.deepEqual((await send(['board'])).result.active.map(t=>t.state),['spec','diagnose'])
 assert.equal((await send(['handoff'])).state,'rejected')
})
for(const cause of ['stop','file','commit']){
 test('Early start · Overlapping checks discard outdated evidence after a concurrent '+cause,async t=>{
  const {send,write,opts,jobs,overlap,revision,progress}=await open(t,true)
  const running=send(['group','red'],{revision,jobs})
  await overlap()
  assert.equal(progress[0].observed,0)
  if(cause==='stop'){
   const result=JSON.parse(execFileSync(node,[cli,'dev','park'],{...opts,input:JSON.stringify({revision,reason:'New instructions arrived'})}))
   assert.equal(result.phase,'closed')
  }else if(cause==='file')write('price.cjs','module.exports=2')
  else execFileSync('git',['-c','user.name=QA','-c','user.email=test@example.invalid','commit','--allow-empty','-qm','new head'],opts)
  write('../resume','ok')
  assert.equal((await running).state,'rejected')
  const state=(await send(['status'])).result
  assert.equal(state.revision,cause==='stop'?6:5)
  assert.equal(state.phase,cause==='stop'?'closed':'build')
  assert.ok(state.tasks.every(t=>t.state==='claimed'))
 })
}
