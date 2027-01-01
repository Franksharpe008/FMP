// Frank Sharpe · First Motion Protocol · MIT
// Host owns execution and verification. Model text never supplies a receipt or executable.
import {completion,digest,stableJSON} from './engine.mjs'
import {choose} from './intent.mjs'
import {memoryPolicy as decide} from './memory-port.mjs'
import {randomUUID} from 'node:crypto'
const label=x=>typeof x==='string'?x.slice(0,113):''
export const scopeLabels=(s,...extra)=>[s?.project,s?.environment,s?.evaluator,s?.profile,...extra].map(label)
const integer=x=>Number.isInteger(x)?x:0
const count=x=>Array.isArray(x)?x.length:-1
export function focus(text,cards,model='default',max=2){
  decide(150,{mode:'focus',trusted:typeof text==='string',count:count(cards),limit:integer(max)})
  return choose('focus',text,cards,model,max).map(c=>({id:c.id,check:c.lesson}))
}
export async function resolveTask({input,scope,strategies,verify,budgetMs=30000,signal}){
  decide(150,{mode:'resolve',labels:scopeLabels(scope),count:count(strategies),trusted:typeof verify==='function'})
  const routes=strategies.map(({name,tool,run})=>({name,tool,run}))
  const calls=routes.map(r=>({name:label(r.name),tool:label(r.tool),callable:typeof r.run==='function'}))
  decide(150,{mode:'callbacks',calls,limit:integer(budgetMs)})
  const start=performance.now(),elapsed=()=>performance.now()-start
  const snapshot=stableJSON(input),inputDigest=digest(snapshot),contract=digest(stableJSON([scope,inputDigest]))
  const trace=[]
  const gate=(reason='')=>decide(154,{aborted:!!signal?.aborted,elapsed:elapsed(),budgetMs,reason})
  const result=(state,answer)=>({contract,state,trace,answer,elapsedMs:elapsed()})
  for(const {name,tool,run} of routes){
    const stop=gate()
    if(stop)return result(stop)
    const request=Object.freeze({contract,attempt:randomUUID(),tool,inputDigest})
    const t=elapsed()
    let reason='execution failed',answer
    try{
      const response=await run(JSON.parse(snapshot),request,trace.at(-1)?.reason,signal)
      const event=response?.event
      reason=completion(request,event,false).reason
      if(reason==='answer failed'&&!gate()){
        const value=stableJSON(response.answer)
        const valid=await verify(JSON.parse(snapshot),JSON.parse(value),signal)
        reason=completion(request,event,valid).reason
        if(reason==='verified')answer=JSON.parse(value)
      }
    }catch{reason='execution failed'}
    trace.push({name,reason,elapsedMs:elapsed()-t})
    const state=gate(reason)
    if(state)return result(state,state==='verified'?answer:undefined)
  }
  return result('unresolved')
}
