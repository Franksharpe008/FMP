import {contracts,runCLI} from './contracts.mjs'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
import {worktree} from './worktree-fixture.mjs'

contracts(13,[
 "a trusted session allows only locally declared tests and rejects stale writes"
],t=>{
 const {cwd,opts,write,save}=worktree(t,'work',true)
 write('.gitignore','private/\n')
 save('test')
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
