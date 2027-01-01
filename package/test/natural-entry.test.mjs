// First Motion Protocol · Frank Sharpe · MIT
import {contracts,skill,runCLI} from './contracts.mjs'
import {entry,recommend} from '../skills/fmp/scripts/task-entry.mjs'
import {annotate} from '../skills/fmp/scripts/opencode-entry.mjs'
import {creativeContext} from '../skills/fmp/scripts/creative.mjs'
contracts(11,()=>{
 let event,parts
 return {
  entry,recommend,creativeContext,
  open:q=>{event=q;parts=q.messages[0].content;return null},
  annotate:()=>{annotate(event);return parts},
  skill,
  short:x=>runCLI(['suggest','--short'],x),suggest:x=>runCLI(['suggest'],x)
 }
})
