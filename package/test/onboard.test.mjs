import {contracts,runCLI} from './contracts.mjs'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
contracts(54,[
 "proposals contain headers only and require a deliberate map before checking original exports",
 "ambiguous fields, reused columns, changed layouts and duplicate headers never auto-pass",
 "ready proposals do not count as clean and the approved map preserves all existing validation",
 "offline walkthrough rejects changed evidence and preserves calling folder",
 "a new map can be saved once without exposing row values or overwriting a file"
],(t,i)=>{
 const cwd=fs.mkdtempSync(join(tmpdir(),i===3?'fmp-zero-':'fmp-business-'))
 t.after(()=>fs.rmSync(cwd,{force:true,recursive:true}))
 const put=(file,text)=>{fs.writeFileSync(join(cwd,file),text);return null}
 return {
  a:text=>put('a.csv',text),b:text=>put('b.csv',text),
  call:({args,input})=>{
   if(input)put('map.json',JSON.stringify(input))
   return runCLI(['onboard','a.csv','b.csv',...args],'',{cwd})
  },
  checkup:()=>{
   const {status,stdout}=spawnSync(process.execPath,[cli,'dev','checkup'],{cwd,encoding:'utf8',timeout:30000})
   return {status,body:JSON.parse(stdout)}
  },
  files:()=>fs.readdirSync(cwd)
 }
})
