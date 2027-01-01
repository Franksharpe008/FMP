import {contracts} from './contracts.mjs'
import {taskEvidence} from '../skills/fmp/scripts/engine.mjs'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {development} from '../skills/fmp/scripts/development.mjs'

function fixture(t,i){
 if(i===1)return {taskEvidence}
 const dir=mkdtempSync(join(tmpdir(),'fmp-crew-')),root=join(dir,'work'),env={...process.env}
 t.after(()=>{process.env=env;rmSync(dir,{recursive:true,force:true})})
 mkdirSync(root)
 Object.assign(process.env,{FMP_HOME:join(dir,'memory'),GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:join(dir,'no-config')})
 const git=(...a)=>execFileSync('git',['-c','user.name=Test','-c','user.email=test@example.invalid','-c','core.hooksPath=/dev/null',...a],{cwd:root,encoding:'utf8'}).trim()
 const write=(f,b)=>writeFileSync(join(root,f),b)
 git('init','-qb','main')
 write('math.cjs','module.exports=x=>x')
 write('legacy.cjs',"require('node:assert').equal(require('./math.cjs')(0),0)")
 git('add','-A');git('commit','-qm','Baseline')
 let revision=0,file,raw
 function send(args,body){
  const result=development(args,{revision,...body},root)
  revision=result.revision
  return result
 }
 return {
  work:()=>git('switch','-qc','work'),
  submit:({op,body})=>send([op],body),
  read:args=>development(args,{},root),
  run:({phase,id,body})=>send(['run',phase,...(id?[id]:[]),'--',process.execPath,id?'new.cjs':'legacy.cjs'],body),
  test:()=>{write('new.cjs',"require('node:assert').equal(require('./math.cjs')(2),4,'wrong total')");return true},
  multiply:()=>{write('math.cjs','module.exports=x=>x*2');return true},
  save:()=>{git('add','-A');return git('commit','-qm','Repair')},
  verify:receipt=>development(['verify-handoff'],receipt,root),
  original:()=>{
   const home=join(process.env.FMP_HOME,'development-v1')
   file=join(home,readdirSync(home).find(x=>x.endsWith('.json')))
   raw=readFileSync(file)
   return JSON.parse(raw).tasks[0]
  },
  replace:task=>{
   const state=JSON.parse(raw)
   state.tasks[0]=task
   writeFileSync(file,JSON.stringify(state))
   return true
  },
  restore:()=>{writeFileSync(file,raw);return true}
 }
}
contracts(38,[
 "Team receipts recheck task evidence through Blood after closure",
 "Blood checks reject missing or contradictory task facts"
],fixture)
