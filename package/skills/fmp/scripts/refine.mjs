// Frank Sharpe · First Motion Protocol · MIT
// Only explicitly supplied host functions run. Never load code from a trial or message.
import {memoryPolicy,need} from './memory-port.mjs'
import {stableJSON,canReuse,digest} from './engine.mjs'
const decision=(action,input)=>memoryPolicy(action,input,65536)
// Keep the existing conservative microsecond gate shared with live reuse.
export function measuredPath(sample){
 const {medians,reference,ratios,floor,improved}=decision(104,{sample})
 const kept=improved&&medians.every((v,i)=>canReuse(true,true,true,reference[i],v))
 return {medians,ratios,floor,kept}
}
export async function refine({baseline,propose,cases,fresh,scope,repeats=3,limit=8,budgetMs=60000,signal}){
  need(typeof baseline==='function'&&typeof propose==='function','Supply trusted baseline and strategy provider')
  const count=x=>Number.isSafeInteger(x)&&x>0?x:0
  const {order,mismatch}=decision(595,{scope:[scope?.project,scope?.profile,scope?.environment,scope?.evaluator].every(v=>typeof v==='string'&&v.trim()),
    controls:Array.isArray(cases)&&fresh?cases.length:0,repeats:count(repeats),limit:count(limit),budget:Number.isFinite(budgetMs)&&budgetMs>0})
  const inputs=structuredClone([...cases,fresh])
  need(new Set(inputs.map(c=>stableJSON(c.input))).size===inputs.length,'Duplicate input')
  const expected=inputs.map(c=>stableJSON(c.expected))
  const contract=digest(stableJSON([scope,inputs,repeats]))
  const start=performance.now(),elapsed=()=>performance.now()-start
  const stop=()=>signal?.aborted?'cancelled':elapsed()>=budgetMs?'budget exhausted':null
  const data=[],tried=new Set(['baseline'])
  let best,original,reason
  async function measure(run,name){
    const times=inputs.map(()=>[])
    for(const j of order){
      if(stop())return {name,valid:false,reason:stop()}
      const t=performance.now()
      try {
        const out=await run(structuredClone(inputs[j].input),signal)
        if(stableJSON(out)!==expected[j])return {name,valid:false,reason:mismatch[j],case:j}
      }catch{return {name,valid:false,reason:'execution failed',case:j}}
      times[j].push(performance.now()-t)
    }
    const reference=original?.valid?original:best
    const {kept,...stats}=measuredPath({times,reference:reference?.medians,best:best?.medians})
    return {name,valid:true,times,...stats,...(name==='baseline'?{}:{kept:!best||kept})}
  }
  original=await measure(baseline,'baseline')
  data.push(original)
  for(;;){
    const trials=data.map(({valid,kept,floor})=>({valid,kept,floor}))
    const plan=decision(476,{trials,limit,reason})
    best=data[plan.retained]
    const retained=best?.name??null
    if(plan.report){
      const {firstGain,squareTarget,needsApproval,question,decision:outcome,...metrics}=plan.report
      return {contract,scope,firstGain,squareTarget,needsApproval,question,retained,...metrics,
       reason:plan.reason,rounds:data,totalMs:elapsed(),decision:outcome}
    }
    if(stop()){reason=stop();continue}
    const choice=await propose(structuredClone({...plan.next,retained,history:data,contract}))
    if(!choice){reason='no further strategies';continue}
    if(stop()){reason=stop();continue}
    need(typeof choice.name==='string'&&choice.name.trim()&&typeof choice.run==='function','Invalid strategy')
    if(tried.has(choice.name)){reason='repeated strategy';continue}
    tried.add(choice.name)
    data.push(await measure(choice.run,choice.name))
  }
}

export function headroom({baselineMs,currentMs,firstGain,minimumMs=null}){
 const measured=x=>Number.isFinite(x)?x:-1
 const out=decision(103,{baselineMs:measured(baselineMs),currentMs:measured(currentMs),
   firstGain:measured(firstGain),minimumMs:minimumMs===null?null:measured(minimumMs)})
 out.minimumMs=minimumMs
 for(const target of out.targets)if(target.additionalFactor===null)target.additionalFactor=Infinity
 return out
}
