// First Motion Protocol · Frank Sharpe · MIT
import {contracts,checked,runCLI,example} from './contracts.mjs'
import {setTimeout as delay} from 'node:timers/promises'
import {audit} from '../skills/fmp/scripts/audit.mjs'
import {refine,headroom} from '../skills/fmp/scripts/refine.mjs'
import {improve} from '../skills/fmp/scripts/improve.mjs'
import {inspire} from '../skills/fmp/scripts/creative.mjs'
import {recall} from '../skills/fmp/scripts/intent.mjs'
contracts(52,()=>({
 audit,headroom,improve,inspire,
 cli:args=>checked(runCLI(args,'',{cwd:new URL('../',import.meta.url)})),
 round:n=>example('rounds/'+n),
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
