// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {runCLI} from './contracts.mjs'
import {readFileSync} from 'node:fs'
import {entry,recommend} from '../skills/fmp/scripts/task-entry.mjs'
import {annotate} from '../skills/fmp/scripts/opencode-entry.mjs'
import {creativeContext} from '../skills/fmp/scripts/creative.mjs'
contracts(11,[
 "natural entry decisions, explicit opt-outs, multi-intent and follow-up boundaries",
 "agent gets a review path, sandbox limits and a short core index",
 "one-line local routing result does not imply host delivery or leak private text",
 "a separate check after a creative request preserves both choices and permissions"
],()=>{
 let event,parts
 return {
  entry,recommend,creativeContext,
  open:q=>{event=q;parts=q.messages[0].content;return null},
  annotate:()=>{annotate(event);return parts},
  skill:()=>readFileSync(new URL('../skills/fmp/SKILL.md',import.meta.url),'utf8'),
  short:x=>runCLI(['suggest','--short'],x),suggest:x=>runCLI(['suggest'],x)
 }
})
