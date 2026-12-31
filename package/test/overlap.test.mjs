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
async function open(t){
 const base=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'fmp-overlap-')))
 const cwd=join(base,'repo')
 fs.mkdirSync(cwd)
 const write=(file,data)=>fs.writeFileSync(join(cwd,file),data)
 const opts={cwd,env:{PATH:process.env.PATH,HOME:base,FMP_HOME:join(base,'home'),FMP_DEV_PROGRESS:'1',FMP_PRESTART_NODE:'1',FMP_OVERLAP_CHECKS:'1',
  FMP_FORCE_GIT_CLI:process.env.FMP_FORCE_GIT_CLI||'0',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},encoding:'utf8'}
 const git=(...args)=>execFileSync('git',args,opts)
 git('init','-qb','work')
 for(const name of names)write(name+'.cjs','module.exports=0')
 write('base.cjs',`const fs=require('node:fs')
 fs.writeFileSync('../started','ok')
 const until=Date.now()+8000
 while(!fs.existsSync('../resume')){
  if(Date.now()>until)process.exit(2)
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5)
 }`)
 git('add','.')
 git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','-qm','fixture')
 const baseline=[node,'base.cjs']
 const readOnly=names.map(k=>[node,k+'-test.cjs'])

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
 assert.equal(fs.existsSync(join(base,'started')),false)
 const running=send(['run','baseline','--',...baseline],{revision})
 for(let i=0;i<400&&!fs.existsSync(join(base,'started'));i++)await wait(10)
 assert.ok(fs.existsSync(join(base,'started')))
 return {running,send,revision,write,opts,git,base}
}
for(const cause of ['none','file','stop','approval','branch','head']){
 test('Overlapped baseline · '+cause,async t=>{
  const {running,send,revision,write,opts,git,base}=await open(t)
  if(cause==='stop'){
   const parked=JSON.parse(execFileSync(node,[cli,'dev','park'],{...opts,input:JSON.stringify({revision,reason:'Withdrawn job'})}))
   assert.equal(parked.phase,'closed')
  }else if(cause==='file')write('price.cjs','module.exports=2')
  else if(cause==='approval'){
   const d=join(base,'home','development-v1')
   const file=join(d,fs.readdirSync(d).find(name=>name.endsWith('.json')))
   const s=JSON.parse(fs.readFileSync(file))
   s.approver='different-owner'
   fs.writeFileSync(file,JSON.stringify(s))
  }else if(cause==='branch')git('switch','-qc','new-branch')
  else if(cause==='head')git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','--allow-empty','-qm','other')
  write('../resume','ok')
  const result=await running
  assert.equal(result.state,cause==='none'?'recorded':'rejected')
  if(cause==='branch')git('switch','-q','work')
  const d=join(base,'home','development-v1')
  const state=JSON.parse(fs.readFileSync(join(d,fs.readdirSync(d).find(name=>name.endsWith('.json')))))
  assert.equal(state.revision,revision+Number(cause==='stop'||cause==='none'))
  assert.equal(!!state.baseline,cause==='none')
  if(cause==='none')assert.equal(state.baseline.launcher,'single-use')
  if(cause==='approval')assert.equal(state.approver,'different-owner')
 })
}
import {snapshot,sessionOperation,load,commit} from '../skills/fmp/scripts/dev-workspace.mjs'
import {assertBranch} from '../skills/fmp/scripts/coordination.mjs'
function temp(t){
 const root=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'fmp-reader-')))
 const old=process.env.FMP_OVERLAP_CHECKS
 process.env.FMP_OVERLAP_CHECKS='1'
 t.after(()=>{if(old===undefined)delete process.env.FMP_OVERLAP_CHECKS;else process.env.FMP_OVERLAP_CHECKS=old;fs.rmSync(root,{recursive:true,force:true})})
 return root
}
test('Journal refuses replacement at unchanged revision and leaves no lock',t=>{
 const root=temp(t),file=join(root,'state')
 commit(file,0,{schema:1,revision:0,tasks:[]})
 const value=load(file)
 fs.appendFileSync(file,' ')
 assert.throws(()=>commit(file,1,value),/Stale/)
 assert.equal(load(file).revision,1)
 assert.equal(fs.existsSync(file+'.lock'),false)
})
test('Fast and standard file lists agree across byte and mode changes and fallbacks',t=>{
 const root=temp(t)
 const git=(...args)=>execFileSync('git',args,{cwd:root,env:{...process.env,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},encoding:'utf8'}).trim()
 git('init','-qb','dev-tests')
 const f=join(root,'rule.cjs')
 fs.writeFileSync(f,Buffer.from([0,1,255]))
 fs.writeFileSync(join(root,'empty'),'')
 fs.writeFileSync(join(root,'naïve'),'value')
 git('add','.')
 git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','-qm','base')
 const read=()=>sessionOperation(()=>snapshot(root),true)
 const check=()=>{const expected=snapshot(root);assert.deepEqual(read(),expected);return expected}
 const start=check()
 fs.writeFileSync(f,Buffer.from([0,1,254]))
 const changed=check()
 assert.notDeepEqual(changed,start)
 fs.chmodSync(f,0o755)
 assert.notDeepEqual(check(),changed)
 fs.writeFileSync(f,Buffer.alloc(70000))
 check()
 fs.mkdirSync(join(root,'more'))
 fs.writeFileSync(join(root,'more','file'),'nested')
 check()
 fs.symlinkSync('rule.cjs',join(root,'alias'))
 assert.throws(read,/regular files|disagree/)
})
test('Fresh lineage observes a branch change at the same commit',t=>{
 const root=temp(t)
 const git=(...args)=>execFileSync('git',args,{cwd:root,env:{...process.env,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},encoding:'utf8'}).trim()
 git('init','-qb','first')
 git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','--allow-empty','-qm','base')
 const s={team:{branch:'first',base:git('rev-parse','HEAD')}}
 const verify=()=>sessionOperation(()=>assertBranch(root,s),true)
 verify()
 git('switch','-qc','other')
 assert.throws(verify,/branch changed/i)
})
