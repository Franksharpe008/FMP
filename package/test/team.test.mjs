import {contracts} from './contracts.mjs'
import {gather} from '../skills/fmp/scripts/worker-pool.mjs'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {development} from '../skills/fmp/scripts/development.mjs'
import {fileURLToPath} from 'node:url'

function fixture(t){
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
 // Only the fixture supplies executable code, working directories and test commands.
 const files={double:'math.cjs',after:'after.cjs',separate:'separate.cjs'}
 const tests={double:'new.cjs',after:'after-test.cjs',separate:'separate-test.cjs',suite:'legacy.cjs'}
 const twice='module.exports=x=>x*2'
 const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url)),dest=join(root,'team')
 let revision=0
 function send(args,body){
  const result=development(args,{revision,...body},root)
  revision=result.revision
  return result
 }
 const script="const x=JSON.parse(require('fs').readFileSync(0));console.log(JSON.stringify({token:x.token,status:'proposal',note:JSON.stringify([process.cwd(),x.packet.task.files,x.permission,process.env.FMP_HOME??null])}))"
 const collect=(body,program)=>gather(['gather','--',process.execPath,'-e',program],body,root)
 return {
  work:()=>git('switch','-qc','work'),
  other:()=>git('switch','-qc','different'),
  save:message=>{git('add','-A');return git('commit','-qm',message)},
  advance:()=>git('commit','--allow-empty','-qm','New HEAD'),
  submit:({op,body})=>send([op],body),
  read:args=>development(args,{},root),
  verify:receipt=>development(['verify-handoff'],receipt,root),
  run:({phase,id='suite',body})=>send(['run',phase,...(id==='suite'?[]:[id]),'--',process.execPath,tests[id]],body),
  test:()=>{write('new.cjs',"require('node:assert').equal(require('./math.cjs')(2),4,'wrong total')");return true},
  conditional:id=>{
   const f=files[id]
   write(tests[id],"require('node:assert').equal(require('node:fs').existsSync('"+f+"')?require('./"+f+"')(2):0,4,'wrong total')")
   return true
  },
  multiply:id=>{write(files[id],twice);return twice},
  add:()=>{write('math.cjs','module.exports=x=>x+x');return true},
  export:()=>execFileSync(process.execPath,[cli,'team','export',dest],{encoding:'utf8',stdio:'pipe'}),
  skill:()=>readFileSync(join(dest,'skills/fmp-team/SKILL.md'),'utf8'),
  collect:q=>collect(q,script),
  forged:q=>collect(q,script.replace('token:x.token','token:0')),
  blocked:q=>collect(q,script.replace("'proposal'","'blocked'")),
  relative:q=>gather(['gather','--','relative'],q,root),
  worker:q=>gather(['gather','--',process.execPath],q,root)
 }
}
contracts(14,[
 "team mode protects the original branch and rejects a change of branch",
 "dispatch is atomic, disjoint and respects prerequisites",
 "whole branch requires independent review bound to current commits and files",
 "isolated team connectors export without changing existing settings",
 "parallel proposal collector binds each reply to its assigned task without applying results",
 "failed branch review blocks dependent work, preserves unrelated approval and requires a real change"
],fixture)
