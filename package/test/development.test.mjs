import {isolated,runCLI} from './contracts.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {worktree} from './worktree-fixture.mjs'
function project({settings,timeout},i,t){
 const {git,write,save,opts:{cwd:root,env}}=worktree(t,'')
 Object.assign(env,settings)
 write('sum.cjs','module.exports=(a,b)=>a-b');write('legacy.cjs',"require('node:assert').equal(require('./sum.cjs')(1,0),1)")
 save('base')
 const roles={peer:{FMP_PROFILE:'peer'},receiver:{FMP_PROFILE:'next-agent'},person:{FMP_PERSON:'different'},project:{FMP_PROJECT:'another'}}
 function call({args,input,role,check}){
  if(args[0]==='run'){
   const file={suite:'legacy.cjs',addition:'addition.cjs'}[check]
   assert.ok(file&&args.length<=3&&!args.includes('--'))
   args=[...args,'--',process.execPath,file]
  }
  const argv=args[0]==='start'?args:['dev',...args]
  return runCLI(argv,JSON.stringify(input),{cwd:root,env:{...env,...roles[role]},timeout})
 }
 // The fixture owns the source bytes and every executable the tests can launch.
 const sum=body=>()=>{write('sum.cjs',body);return true}
 const trial=body=>()=>{write('addition.cjs',body);return true}
 const example=label=>trial("require('node:assert').equal(require('./sum.cjs')(1,2),3,'"+label+"')")
 return {
  call,head:()=>git('rev-parse','HEAD'),changes:()=>git('status','--porcelain'),
  present:dir=>fs.existsSync(join(dir,'sum.cjs')),
  initial:example('addition mismatch'),regression:example('not a sum'),
  missing:trial("throw Error('missing feature')"),empty:trial(''),
  fixed:sum('module.exports=(a,b)=>a+b'),revised:sum('module.exports=(a,b)=>a + b'),
  zero:sum('module.exports=()=>0'),three:sum('module.exports=()=>3'),negative:sum('module.exports=()=>-1'),
  extra:()=>{write('new-file','unreviewed');return true}
 }
}
isolated(15,project)
