import {contracts} from './contracts.mjs'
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
 const roles={peer:{FMP_PROFILE:'peer'},receiver:{FMP_PROFILE:'next-agent'},person:{FMP_PERSON:'different'},project:{FMP_PROJECT:'another'}}
 function call({args,input,role,check}){
  if(args[0]==='run'){
   const file={suite:'legacy.cjs',addition:'addition.cjs'}[check]
   assert.ok(file&&args.length<=3&&!args.includes('--'))
   args=[...args,'--',process.execPath,file]
  }
  const argv=args[0]==='start'?args:['dev',...args]
  const p=spawnSync(process.execPath,[cli,...argv],{cwd:root,encoding:'utf8',input:JSON.stringify(input),env:{...env,...roles[role]},timeout:10000})
  if(p.error)throw p.error
  assert.notEqual(p.status,null)
  return {status:p.status,stderr:p.stderr,body:p.status===0?JSON.parse(p.stdout):null}
 }
 // The fixture owns the source bytes and every executable the tests can launch.
 const sum=body=>()=>{write('sum.cjs',body);return true}
 const trial=body=>()=>{write('addition.cjs',body);return true}
 const example=label=>trial("require('node:assert').equal(require('./sum.cjs')(1,2),3,'"+label+"')")
 return {
  call,head:()=>git('rev-parse','HEAD'),changes:()=>git('status','--porcelain'),
  present:dir=>fs.existsSync(path.join(dir,'sum.cjs')),
  initial:example('addition mismatch'),regression:example('not a sum'),
  missing:trial("throw Error('missing feature')"),empty:trial(''),
  fixed:sum('module.exports=(a,b)=>a+b'),revised:sum('module.exports=(a,b)=>a + b'),
  zero:sum('module.exports=()=>0'),three:sum('module.exports=()=>3'),negative:sum('module.exports=()=>-1'),
  extra:()=>{write('new-file','unreviewed');return true}
 }
}
contracts(15,[
 "all fifteen reference skills are accessible as data without launching an external hook",
 "development entry stays off before opt-in, resumes across models and rejects stale writers",
 "isolated start makes a new git worktree without altering the original",
 "new branch workflow runs red and green, two reviews and the original full suite before completion",
 "different checks, unexpected failures, changed tests and stale review cannot pass",
 "feedback blocks the next step and requires a checked revision",
 "independent work can be handed off while conflicting paths and dependencies wait",
 "receiver verifies the actual tree and invalidates altered receipts and edits",
 "failed repair persists and requires diagnosis, then re-evaluation and an independent reviewer"
],project)
