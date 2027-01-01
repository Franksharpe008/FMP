import {contracts} from './contracts.mjs'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import oc,{annotate} from '../skills/fmp/scripts/opencode-entry.mjs'
import {entry} from '../skills/fmp/scripts/task-entry.mjs'
const agy=fileURLToPath(new URL('../skills/fmp/scripts/antigravity-entry.mjs',import.meta.url))
contracts(55,[
 "both original misses trigger real inspiration checks with a verification cue",
 "Antigravity initial invocation only, no access to transcript or task paths",
 "OpenCode attaches once to the current user input and preserves all other parts",
 "abstain on unrelated or opt-out prompts and no duplicate hidden work",
 "independent routes, preserved constraints and no automatic execution",
 "standalone host guidance points at the offline list and applies to short requests"
],()=>{
 const hooks=new Map()
 let event,user
 return {
  entry,skill:()=>readFileSync(new URL('../skills/fmp/SKILL.md',import.meta.url),'utf8'),
  gravity:q=>{
   const {status,stdout}=spawnSync(process.execPath,[agy],{input:JSON.stringify(q),env:{PATH:process.env.PATH},encoding:'utf8'})
   return {status,body:JSON.parse(stdout)}
  },
  async setup(q){
   await oc.setup({session:{hook:(n,h)=>{hooks.set(n,h)}}})
   event=q;user=q.messages[0]
   return null
  },
  async context(){await hooks.get('context')(event);return {event,user}},
  annotate:q=>{annotate(q);return q}
 }
})
