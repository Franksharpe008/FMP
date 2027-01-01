// Frank Sharpe · First Motion Protocol · MIT
// Only explicitly supplied host functions run. Never load code from a trial or message.
import {advise} from './advisor.mjs'
import {stableJSON,canReuse,digest} from './engine.mjs'
const require=(pass,msg)=>{if(!pass)throw Error(msg)}
function decision(action,input){
 const result=advise(action,JSON.stringify(input),65536)
 require(!result.error,result.error)
 return result
}
// Keep the existing conservative microsecond gate shared with live reuse.
export function measuredPath(sample){
 const {medians,reference,ratios,floor,improved}=decision(104,{sample})
 const kept=improved&&medians.every((v,i)=>canReuse(true,true,true,reference[i],v))
 return {medians,ratios,floor,kept}
}
export async function refine({baseline,propose,cases,fresh,scope,repeats=3,limit=8,budgetMs=60000,signal}){
  require(typeof baseline==='function'&&typeof propose==='function','Supply trusted baseline and strategy provider')
  require([scope?.project,scope?.profile,scope?.environment,scope?.evaluator].every(v=>typeof v==='string'&&v.trim()),'Freeze project, profile, environment and evaluator')
  require(Array.isArray(cases)&&cases.length>=3&&cases.length<=64&&fresh,'Supply three controls and a distinct reserved case')
  require(Number.isInteger(repeats)&&repeats>=3&&repeats<=32&&Number.isInteger(limit)&&limit>0&&limit<=32&&Number.isFinite(budgetMs)&&budgetMs>0,'Bound the repeat, strategy and time budgets')
  const inputs=structuredClone([...cases,fresh])
  require(new Set(inputs.map(c=>stableJSON(c.input))).size===inputs.length,'Duplicate input')
  const expected=inputs.map(c=>stableJSON(c.expected))
  const contract=digest(stableJSON([scope,inputs,repeats]))
  const start=performance.now(),elapsed=()=>performance.now()-start
  const stop=()=>signal?.aborted?'cancelled':elapsed()>=budgetMs?'budget exhausted':null
  const data=[],tried=new Set(['baseline'])
  let best=null,original,reason='strategy limit'
  async function measure(run,name){
    const times=inputs.map(()=>[])
    for(let i=0;i<repeats;i++){
      for(let n=0;n<inputs.length;n++){
        if(stop())return {name,valid:false,reason:stop()}
        const j=(n+i)%inputs.length
        const t=performance.now()
        try {
          const out=await run(structuredClone(inputs[j].input),signal)
          if(stableJSON(out)!==expected[j])return {name,valid:false,reason:j===cases.length?'fresh mismatch':'control mismatch',case:j}
        }catch{return {name,valid:false,reason:'execution failed',case:j}}
        times[j].push(performance.now()-t)
      }
    }
    const reference=original?.valid?original:best
    const {kept,...stats}=measuredPath({times,reference:reference?.medians,best:best?.medians})
    return {name,valid:true,times,...stats,...(name==='baseline'?{}:{kept:!best||kept})}
  }
  original=await measure(baseline,'baseline')
  data.push(original)
  if(original.valid)best=original
  for(let i=1;i<=limit;i++){
    if(stop()){reason=stop();break}
    const choice=await propose(structuredClone({round:i,retained:best?.name??null,history:data,minimum:10,stretch:20,contract}))
    if(!choice){reason='no further strategies';break}
    if(stop()){reason=stop();break}
    require(typeof choice.name==='string'&&choice.name.trim()&&typeof choice.run==='function','Invalid strategy')
    if(tried.has(choice.name)){reason='repeated strategy';break}
    tried.add(choice.name)
    const row=await measure(choice.run,choice.name)
    data.push(row)
    if(row.kept){
      best=row
      if(original.valid&&row.floor>10){reason='awaiting user decision';break}
    }
  }
  const finish={valid:original.valid,retained:!!best,floor:best?.floor,first:data.find(t=>t.kept&&t.floor>1)?.floor,reason}
  const {firstGain,squareTarget,needsApproval,question,decision:outcome,...metrics}=decision(104,{finish})
  return {contract,scope,firstGain,squareTarget,needsApproval,question,retained:best?.name??null,...metrics,
    reason,rounds:data,totalMs:elapsed(),decision:outcome}
}

export function headroom({baselineMs,currentMs,firstGain,minimumMs=null}){
 const measured=x=>Number.isFinite(x)?x:-1
 const out=decision(103,{baselineMs:measured(baselineMs),currentMs:measured(currentMs),
   firstGain:measured(firstGain),minimumMs:minimumMs===null?null:measured(minimumMs)})
 out.minimumMs=minimumMs
 for(const target of out.targets)if(target.additionalFactor===null)target.additionalFactor=Infinity
 return out
}
