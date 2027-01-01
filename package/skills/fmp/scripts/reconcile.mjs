// First Motion Protocol · Frank Sharpe · MIT
import checks from './batch.cjs'
import {restartFlags,recordIndex} from './engine.mjs'
import {adapt} from './adaptive.mjs'
import {memoryPolicy as policy} from './memory-port.mjs'
export const {parseCSV}=checks
export const reconcile=batch=>checks.reconcile(batch,restartFlags,recordIndex)

// An opt-in adapter for hosts already asking a model to check a structured batch.
// Pass a read-only callback, never untrusted code. No model or network is required.
export async function reconcileWithAgent(batch,{ask,project,profile,environment,signal,budgetMs}){
  if(typeof ask!=='function')throw Error('A trusted batch reader is required')
  checks.validate(batch)
  const completed=(answer,event)=>({answer,event:{...event,status:'completed'}})
  const plan=policy(930,null)
  Object.assign(plan.scope,{project,profile,environment})
  const [reader,index]=plan.strategies
  reader.run=async(input,event,reason,abort)=>{
    const findings=await ask(input,abort)
    if(!Array.isArray(findings)||findings.length>30000||
      !findings.every(x=>Array.isArray(x)&&x.length===2&&x.every(s=>typeof s==='string'&&s.length<=512)))
      throw Error('Invalid findings')
    return completed(findings.slice().sort(([a,b],[c,d])=>a<c?-1:a>c?1:b<d?-1:b>d?1:0),event)
  }
  index.run=(input,event)=>completed(checks.indexed(input),event)
  const {state,answer,trace,adaptation}=await adapt({...plan,input:batch,signal,budgetMs,
    verify:(input,answer)=>JSON.stringify(checks.merged(input,restartFlags))===JSON.stringify(answer)
  })
  return {findings:answer,...policy(931,{state,count:answer?.length,trace}),...adaptation}
}
