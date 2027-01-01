import {contracts,runCLI} from './contracts.mjs'
import {join} from 'node:path'
import {mkdirSync,mkdtempSync,writeFileSync,existsSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'

contracts(13,[
 "a trusted session allows only locally declared tests and rejects stale writes"
],t=>{
 const home=mkdtempSync(join(tmpdir(),'fmp-test-')),cwd=join(home,'project')
 t.after(()=>rmSync(home,{recursive:true,force:true}))
 mkdirSync(cwd)
 const opts={cwd,encoding:'utf8',env:{PATH:process.env.PATH,HOME:home,FMP_HOME:join(home,'private'),GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'}}
 const git=(...a)=>execFileSync('git',a,opts)
 git('init','-qb','work')
 writeFileSync(join(cwd,'.gitignore'),'private/\n')
 git('add','.gitignore')
 git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','test')
 const allowed=[process.execPath,'--version']
 const denied=[process.execPath,'-e',"require('node:fs').writeFileSync('forbidden','bad')"]
 return {
  commands:()=>({allowed,denied}),
  session:records=>{
   const input=records.map(r=>typeof r==='string'?r:JSON.stringify(r)).join('\n')+'\n'
   const {status,stdout}=runCLI(['dev','session',JSON.stringify([allowed])],input,opts)
   return {status,rows:stdout.trim().split('\n').map(s=>JSON.parse(s)),wrote:existsSync(join(cwd,'forbidden'))}
  }
 }
})
