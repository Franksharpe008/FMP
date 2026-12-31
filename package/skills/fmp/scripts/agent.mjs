// Frank Sharpe · First Move Protocol · MIT
// Host owns execution and verification. Model text never supplies a receipt or executable.
import {completion,digest,profile,select,stableJSON} from './engine.mjs'
import {randomUUID} from 'node:crypto'
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const label=x=>typeof x==='string'&&/^[A-Za-z0-9_.:/-]{1,112}$/.test(x)
export function focus(text,cards,model='default',max=2){
  need(typeof text==='string'&&Array.isArray(cards)&&cards.length<=64,'Expected task text and scoped check cards')
  need(Number.isInteger(max)&&max>=1&&max<=4,'Select one to four checks')
  profile(model)
  const active=cards.filter(c=>c.eligible===true&&c.profile===model)
  const selected=[]
  while(active.length&&selected.length<max){
    const pick=select(text,active,model)
    if(!pick)break
    active.splice(active.indexOf(pick),1)
    if(!selected.some(c=>c.id===pick.id))selected.push(pick)
  }
  return selected.map(c=>({id:c.id,check:c.lesson}))
}
export async function resolveTask({input,scope,strategies,verify,budgetMs=30000,signal}){
  need([scope?.project,scope?.environment,scope?.evaluator,scope?.profile].every(label),'Missing task scope')
  need(Array.isArray(strategies)&&strategies.length>0&&strategies.length<=8&&typeof verify==='function','Use one to eight trusted strategies and an independent verifier')
  const routes=strategies.map(({name,tool,run})=>({name,tool,run}))
  need(routes.every(r=>label(r.name)&&label(r.tool)&&typeof r.run==='function')&&new Set(routes.map(r=>r.name)).size===routes.length,'Strategies must be distinct trusted callbacks')
  need(Number.isInteger(budgetMs)&&budgetMs>0&&budgetMs<=600000,'Invalid task budget')
  const start=performance.now(),elapsed=()=>performance.now()-start
  const snapshot=stableJSON(input),inputDigest=digest(snapshot),contract=digest(stableJSON([scope,inputDigest]))
  const trace=[]
  const stop=()=>signal?.aborted?'cancelled':elapsed()>=budgetMs?'time budget':null
  const result=(state,answer)=>({contract,state,trace,answer,elapsedMs:elapsed()})
  for(const {name,tool,run} of routes){
    if(stop())return result(stop())
    const request=Object.freeze({contract,attempt:randomUUID(),tool,inputDigest})
    const t=elapsed()
    let reason='execution failed',answer
    try{
      const response=await run(JSON.parse(snapshot),request,trace.at(-1)?.reason,signal)
      const event=response?.event
      reason=completion(request,event,false).reason
      if(reason==='answer failed'&&!stop()){
        const value=stableJSON(response.answer)
        const valid=await verify(JSON.parse(snapshot),JSON.parse(value),signal)
        reason=completion(request,event,valid).reason
        if(reason==='verified')answer=JSON.parse(value)
      }
    }catch{reason='execution failed'}
    trace.push({name,reason,elapsedMs:elapsed()-t})
    if(stop())return result(stop())
    if(reason==='verified')return result('verified',answer)
  }
  return result('unresolved')
}
