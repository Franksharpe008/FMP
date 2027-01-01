import {contracts,runCLI} from './contracts.mjs'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync,readFileSync,existsSync,readdirSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {search,suggest} from '../skills/fmp/scripts/entry.mjs'
const root=resolve('skills/fmp')
const read=file=>readFileSync(join(root,file),'utf8')

contracts(31,[
 "offline catalog covers all entries with real guides and local links",
 "read-only search covers creative, business, agent and code work",
 "the research error preserves failure and explains the appropriate command",
 "router handles ambiguous and negative requests with no automatic action",
 "normal entry preserves context and returns only advice",
 "portable client handshake and all advertised tools are read-only",
 "malformed, oversized, unknown and state-changing calls fail closed and the connection recovers"
],(t,i)=>{
 if(!i)return {
  search,catalog:()=>read('references/capabilities.md'),exists:file=>existsSync(join(root,file)),
  links:file=>Array.from(read(file).matchAll(/\]\(([^)]+)\)/g),([,link])=>existsSync(resolve(root,dirname(file),link)))
 }
 const cwd=mkdtempSync(join(tmpdir(),'fmp-entry-'))
 t.after(()=>rmSync(cwd,{recursive:true,force:true}))
 const env={HOME:cwd,PATH:process.env.PATH,FMP_HOME:join(cwd,'local')}
 return {
  search,suggest,
  run:({command,input})=>{
   const {status,stdout,stderr}=runCLI(command.split(' '),input,{cwd,env})
   return {status,text:stdout+stderr,files:command.startsWith('start')?null:readdirSync(cwd)}
  },
  research:text=>/research job ID.*\s+Next:.*resume.*dev status/.test(text),
  unknown:text=>/Unknown command.*fmp find/.test(text),
  repair:text=>/repair.md/.test(text)
 }
})
