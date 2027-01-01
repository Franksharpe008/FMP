// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {completion,digest,restartFlags} from '../skills/fmp/scripts/engine.mjs'
import {focus,resolveTask} from '../skills/fmp/scripts/agent.mjs'
contracts(51,()=>{
 let event,calls=0,reason
 const done=req=>({...req,status:'completed'})
 const run={
  model(i,r){i.rows.length=0;return {event:done(r),answer:0}},
  native(i,r,why){reason=why;calls++;return {event:done(r),answer:i.rows.reduce((n,x)=>n+Number(x%2===0),0)}},
  extra(){calls++},
  first(_,r){event=done(r);return {answer:2}},
  second:()=>({event,answer:2}),
  error(){throw Error('local')},
  async late(_,r){calls++;await new Promise(ok=>setTimeout(ok,15));return {event:done(r),answer:2}}
 }
 const routes=Object.fromEntries(Object.entries(run).map(([name,run])=>[name,{name,tool:'count',run}]))
 return {digest,completion:([q,e,v])=>completion(q,e,v),focus:a=>focus(...a),restartFlags,sparse:n=>restartFlags([new Array(n)]),
  async resolve({input,scope,names,budgetMs,abort}){
   const out=await resolveTask({input,scope,strategies:names.map(n=>routes[n]),budgetMs,signal:abort?AbortSignal.abort():undefined,
    verify:(i,v)=>v===i.rows.filter(x=>x%2===0).length})
   return {out,input,calls,reason,undefinedAnswer:out.answer===undefined}
  }}
},{cli:['check-runs']})
