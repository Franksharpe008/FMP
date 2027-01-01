import {contracts,runCLI} from './contracts.mjs'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
import {worktree} from './worktree-fixture.mjs'

contracts(13,t=>{
 const {cwd,opts,write,save}=worktree(t,'work',true)
 write('.gitignore','private/\n')
 save('test')
 const allowed=[process.execPath,'--version']
 const denied=[process.execPath,'-e',"require('node:fs').writeFileSync('forbidden','bad')"]
 return {
  commands:()=>({allowed,denied}),
  session:input=>{
   const {status,stdout}=runCLI(['dev','session',JSON.stringify([allowed])],input,opts)
   return {status,rows:stdout.trim().split('\n').map(s=>JSON.parse(s)),wrote:existsSync(join(cwd,'forbidden'))}
  }
 }
})
