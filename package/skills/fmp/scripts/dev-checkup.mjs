// Frank Sharpe · First Move Protocol · MIT
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {need} from './dev-workspace.mjs'
const cli=fileURLToPath(new URL('./fmp.mjs',import.meta.url))

export function walkthrough(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fmp-walkthrough-'))
 try{
  const cwd=path.join(dir,'sandbox')
  fs.mkdirSync(cwd)
  const env={PATH:process.env.PATH,HOME:dir,TMPDIR:dir,FMP_HOME:path.join(dir,'local'),FMP_PROFILE:'demo-writer',GIT_CONFIG_GLOBAL:os.devNull,GIT_CONFIG_NOSYSTEM:'1',GIT_TERMINAL_PROMPT:'0'}
  if(process.env.SystemRoot)env.SystemRoot=process.env.SystemRoot
  function run(program,args,body,stale=false){
   const p=spawnSync(program,args,{cwd,input:JSON.stringify(body),env,encoding:'utf8',timeout:12000})
   if(stale){need(p.status===1&&/stale final evidence/i.test(p.stderr),'Changed evidence was not rejected');return true}
   need(!p.error&&p.status===0,p.stderr.trim().slice(0,300)||'Checkup failed. Check Node and Git.')
   return p.stdout
  }
  const write=(file,body)=>fs.writeFileSync(path.join(cwd,file),body)
  const gitRun=(...a)=>run('git',['-c','core.hooksPath='+os.devNull,...a])
  gitRun('init','-q')
  write('price.cjs','module.exports=(old,offer,locked)=>offer')
  write('before.cjs',"require('node:assert/strict').equal(require('./price.cjs')(90,100,false),100)")
  gitRun('add','-A')
  gitRun('-c','user.name=Example','-c','user.email=test@example.invalid','commit','-qm','Example baseline')
  let revision=0
  function send(action,info={}){
   const args=Array.isArray(action)?action:[action]
   const r=JSON.parse(run(process.execPath,[cli,'dev',...args],{...info,revision}))
   revision=r.revision
   return r
  }
  send('design',{scope:'small',goal:'Preserve contract prices',accept:['Unlocked prices update','Locked prices stay the same'],alternatives:['Guard in the calculator','Filter orders before export'],choice:0})
  send('plan',{tasks:[{id:'protect',files:['price.cjs'],tests:['lock.cjs'],outcome:'Respect the flag',check:'Locked price is unchanged'}]})
  send('approve',{by:'example-owner'})
  send(['run','baseline','--',process.execPath,'before.cjs'])
  send('claim',{id:'protect',by:'example-writer'})
  write('lock.cjs',"require('node:assert/strict').equal(require('./price.cjs')(90,100,true),90,'locked value changed')")
  const test=stage=>['run',stage,'protect','--',process.execPath,'lock.cjs']
  const red=send(test('red'),{signal:'locked value changed'})
  write('price.cjs','module.exports=(old,offer,locked)=>locked?old:offer')
  const green=send(test('green'))
  env.FMP_PROFILE='demo-reviewer'
  for(const stage of ['spec','quality'])send('review',{id:'protect',stage,by:'example-reviewer',pass:true,note:'Simulated check of the price rule and implementation'})
  send(['run','verify','--',process.execPath,'before.cjs'])
  send('finish',{decision:'keep'})
  const receipt=send('handoff')
  env.FMP_PROFILE='demo-receiver'
  const verify=[cli,'dev','verify-handoff']
  const verified=JSON.parse(run(process.execPath,verify,receipt)).matched
  write('price.cjs','module.exports=()=>0')
  const staleRejected=run(process.execPath,verify,receipt,true)
  need(verified&&red.check.exit===1&&green.check.exit===0,'Unverified development walkthrough')
  return {verified,staleRejected,failingTestObserved:true,repairPassed:true,originalCheckPassed:true,scope:'Temporary Git repository. Review roles are simulated. No app or model access.'}
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
