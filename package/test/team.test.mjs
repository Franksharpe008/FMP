import {contracts} from './contracts.mjs'
import {gather} from '../skills/fmp/scripts/worker-pool.mjs'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {cli} from './worktree-fixture.mjs'
import {teamProject} from './team-fixture.mjs'

function fixture(t){
 const {root,git,write,files,tests,shared}=teamProject(t)
 const dest=join(root,'team')
 const script="const x=JSON.parse(require('fs').readFileSync(0));console.log(JSON.stringify({token:x.token,status:'proposal',note:JSON.stringify([process.cwd(),x.packet.task.files,x.permission,process.env.FMP_HOME??null])}))"
 const collect=(body,program)=>gather(['gather','--',process.execPath,'-e',program],body,root)
 return {
  ...shared,
  other:()=>git('switch','-qc','different'),
  advance:()=>git('commit','--allow-empty','-qm','New HEAD'),
  conditional:id=>{
   const f=files[id]
   write(tests[id],"require('node:assert').equal(require('node:fs').existsSync('"+f+"')?require('./"+f+"')(2):0,4,'wrong total')")
   return true
  },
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
contracts(14,fixture)
