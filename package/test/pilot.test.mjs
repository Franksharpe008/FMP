// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {audit} from '../skills/fmp/scripts/audit.mjs'
import {refine,headroom} from '../skills/fmp/scripts/refine.mjs'
import {improve} from '../skills/fmp/scripts/improve.mjs'
import {inspire} from '../skills/fmp/scripts/creative.mjs'
import {recall} from '../skills/fmp/scripts/intent.mjs'
contracts(52,[
 "stop automatically after a verified gain beyond 10x, retaining evidence",
 "never claim acceleration against an invalid baseline or repeat an exhausted strategy",
 "one square, fixed baseline, measured floor and no automatic authorization",
 "no stale reuse across studio restarts, environments, projects or evaluators",
 "email scope keeps tag and branch apart, ambiguity stays unresolved",
 "keep partial scans visible and preserve ordering",
 "limited intent rules suppress wrong domain and wrong model"
],()=>({
 audit,headroom,improve,inspire,
 cli:args=>JSON.parse(execFileSync(process.execPath,['skills/fmp/scripts/fmp.mjs',...args],{cwd:new URL('../',import.meta.url)})),
 round:n=>JSON.parse(readFileSync(new URL('../examples/rounds/'+n+'.json',import.meta.url))),
 recall:([text,m,...profile])=>{const hit=recall(text,[m],...profile);return {same:hit===m,empty:hit===null}},
 async refine({trial,...spec}){
  const calls=[],direct=n=>n+1
  const ac=new AbortController()
  if(trial==='cancel')ac.abort()
  const result=await refine({...spec,signal:trial==='cancel'?ac.signal:undefined,
   baseline:trial==='repeat'?n=>n:async n=>{await delay(2);return n+1},
   propose:({round,history})=>{
    if(trial==='cancel')throw Error('cancelled')
    if(trial==='repeat')return {name:'repair',run:direct}
    calls.push({round,reason:history.at(-1).reason})
    return round===1?{name:'wrong on reserve',run:n=>n===4?0:n+1}:{name:'direct',run:direct}
   }})
  return {result,calls}
 }
}))
