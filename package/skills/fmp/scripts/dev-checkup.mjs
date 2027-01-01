// Frank Sharpe · First Move Protocol · MIT
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {need,worktree} from './dev-workspace.mjs'
const cli=fileURLToPath(new URL('./fmp.mjs',import.meta.url))

export function walkthrough(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fmp-walkthrough-'))
 try{
  const cwd=path.join(dir,'sandbox')
  fs.mkdirSync(cwd)
  const {steps,environment,flags,commit,receiver}=worktree(675,os.devNull)
  const env={PATH:process.env.PATH,HOME:dir,TMPDIR:dir,FMP_HOME:path.join(dir,'local'),...environment}
  if(process.env.SystemRoot)env.SystemRoot=process.env.SystemRoot
  function run(program,args,body,stale=false){
   const p=spawnSync(program,args,{cwd,input:JSON.stringify(body),env,encoding:'utf8',timeout:12000})
   if(stale)return p.status===1&&/stale final evidence/i.test(p.stderr)
   need(!p.error&&p.status===0,p.stderr.trim().slice(0,300)||'Checkup failed. Check Node and Git.')
   return p.stdout
  }
  const write=(file,body)=>fs.writeFileSync(path.join(cwd,file),body)
  const gitRun=(...a)=>run('git',[...flags,...a])
  gitRun('init','-q')
  write('price.cjs','module.exports=(old,offer,locked)=>offer')
  write('before.cjs',"require('node:assert/strict').equal(require('./price.cjs')(90,100,false),100)")
  gitRun('add','-A')
  gitRun(...commit)
  const checks={}
  let revision=0,receipt
  for(const {args,profile,input,stage,script} of steps){
   env.FMP_PROFILE=profile
   if(stage){
    if(stage==='red')write('lock.cjs',"require('node:assert/strict').equal(require('./price.cjs')(90,100,true),90,'locked value changed')")
    if(stage==='green')write('price.cjs','module.exports=(old,offer,locked)=>locked?old:offer')
    args.push('--',process.execPath,script)
   }
   receipt=JSON.parse(run(process.execPath,[cli,'dev',...args],{...input,revision}))
   revision=receipt.revision
   if(stage)checks[stage]=receipt.check.exit
  }
  env.FMP_PROFILE=receiver
  const verify=[cli,'dev','verify-handoff']
  const verified=JSON.parse(run(process.execPath,verify,receipt)).matched
  write('price.cjs','module.exports=()=>0')
  const staleRejected=run(process.execPath,verify,receipt,true)
  return worktree(162,{verified,staleRejected,red:checks.red,green:checks.green,original:checks.verify}).report
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
