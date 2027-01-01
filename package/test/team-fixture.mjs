// Frank Sharpe · MIT. Each test owns an isolated team journal and revision.
import {development} from '../skills/fmp/scripts/development.mjs'
import {worktree} from './worktree-fixture.mjs'

export function teamProject(t){
 const {cwd:root,git,write,save,opts}=worktree(t,'main')
 const original={...process.env}
 t.after(()=>{process.env=original})
 Object.assign(process.env,opts.env)
 write('math.cjs','module.exports=x=>x')
 write('legacy.cjs',"require('node:assert').equal(require('./math.cjs')(0),0)")
 save('Baseline')
 let revision=0
 function send(args,body){
  const result=development(args,{revision,...body},root)
  revision=result.revision
  return result
 }
 // Keep test scripts and executable selection inside the trusted fixture.
 const files={double:'math.cjs',after:'after.cjs',separate:'separate.cjs'}
 const tests={double:'new.cjs',after:'after-test.cjs',separate:'separate-test.cjs',suite:'legacy.cjs'}
 const twice='module.exports=x=>x*2'
 const shared={
  save:message=>save(message??'Repair'),
  run:({phase,id='suite',body})=>send(['run',phase,...(id==='suite'?[]:[id]),'--',process.execPath,tests[id]],body),
  multiply:id=>{write(files[id??'double'],twice);return id===null?true:twice},
  work:()=>git('switch','-qc','work'),
  submit:({op,body})=>send([op],body),
  read:args=>development(args,{},root),
  verify:receipt=>development(['verify-handoff'],receipt,root),
  test:()=>{write('new.cjs',"require('node:assert').equal(require('./math.cjs')(2),4,'wrong total')");return true}
 }
 return {root,git,write,files,tests,shared}
}
