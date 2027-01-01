// First Motion Protocol · Frank Sharpe · MIT
import checks from './batch.cjs'
import {restartFlags,recordIndex} from './engine.mjs'
import {adapt} from './adaptive.mjs'
export const {parseCSV}=checks
export const reconcile=batch=>checks.reconcile(batch,restartFlags,recordIndex)

// An opt-in adapter for hosts already asking a model to check a structured batch.
// Pass a read-only callback, never untrusted code. No model or network is required.
export async function reconcileWithAgent(batch,{ask,project,profile,environment,signal,budgetMs}){
  if(typeof ask!=='function')throw Error('A trusted batch reader is required')
  checks.validate(batch)
  const completed=(answer,event)=>({answer,event:{...event,status:'completed'}})
  const outcome=await adapt({family:'batch-review',version:'1',input:batch,signal,budgetMs,
    scope:{project,profile,environment,evaluator:'merge-blood-1'},
    strategies:[
      {name:'agent',tool:'review',readOnly:true,async run(input,event,reason,abort){
        const findings=await ask(input,abort)
        if(!Array.isArray(findings)||findings.length>30000||
          !findings.every(x=>Array.isArray(x)&&x.length===2&&x.every(s=>typeof s==='string'&&s.length<=512)))
          throw Error('Invalid findings')
        return completed(findings.slice().sort(([a,b],[c,d])=>a<c?-1:a>c?1:b<d?-1:b>d?1:0),event)
      }},
      {name:'index',tool:'local',readOnly:true,run(input,event){return completed(checks.indexed(input),event)}}
    ],
    verify:(input,answer)=>JSON.stringify(checks.merged(input,restartFlags))===JSON.stringify(answer)
  })
  if(outcome.state!=='verified')throw Error('No verified result. '+outcome.state)
  return {findings:outcome.answer,state:outcome.answer.length?'review':'clean',
    attempts:outcome.trace.map(({name,reason})=>({name,reason})),...outcome.adaptation}
}
