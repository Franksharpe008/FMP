// Frank Sharpe · First Move Protocol · MIT
// Only explicitly supplied host functions run. Never load code from a trial or message.
import {stableJSON,canReuse,digest} from './engine.mjs'
const require=(pass,msg)=>{if(!pass)throw Error(msg)}
const median=a=>{const s=a.slice().sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2}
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
    return {name,valid:true,times,medians:times.map(median)}
  }
  original=await measure(baseline,'baseline')
  data.push(original)
  if(original.valid){
    best=original
    original.ratios=original.medians.map(()=>1)
    original.floor=1
  }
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
    if(!row.valid)continue
    const reference=original.valid?original:best
    row.ratios=row.medians.map((v,j)=>reference?reference.medians[j]/Math.max(v,.000001):1)
    row.floor=Math.min(...row.ratios)
    if(!best||row.medians.every((v,j)=>v<best.medians[j]&&canReuse(true,true,true,reference.medians[j],v)
          &&row.times[j].every(t=>t<=2*reference.medians[j]))){
      row.kept=true
      best=row
      if(original.valid&&row.floor>10){reason='awaiting user decision';break}
    }else row.kept=false
  }
  const floor=original.valid?best.floor:null
  const firstGain=original.valid?data.find(t=>t.kept&&t.floor>1)?.floor:null
  const squareTarget=firstGain?firstGain**2:null
  const ask=reason==='awaiting user decision'
  return {contract,scope,firstGain:firstGain??null,squareTarget,needsApproval:ask,question:ask?'This workload passed 10× with matching checks. Continue improving capability, speed, accuracy and reasoning?':null,retained:best?.name??null,minimumMet:floor>=10,stretchMet:floor>=20,
    worstCaseSpeedup:floor,reason,rounds:data,totalMs:elapsed(),decision:!best?'no valid path':!original.valid?'corrected, retime against a valid control':floor>=10?'target reached':'below target, investigate next bottleneck'}
}

// Forecast only. A target never supplies permission to start another experiment.
export function headroom({baselineMs,currentMs,firstGain,minimumMs=null}){
  require([baselineMs,currentMs,firstGain].every(x=>Number.isFinite(x)&&x>0)&&firstGain>1,'Supply measured times and first gain above one')
  require(minimumMs===null||Number.isFinite(minimumMs)&&minimumMs>=0&&minimumMs<=currentMs,'Invalid measured floor')
  const current=baselineMs/currentMs,square=firstGain**2
  require([current,square].every(Number.isFinite),'Targets out of range')
  const targets=[...new Set([10,20,30,100,square])].sort((a,b)=>a-b).map(gain=>{
    const budgetMs=baselineMs/gain
    return {gain,budgetMs,additionalFactor:Math.max(1,gain/current),state:gain<=current?'already measured or exceeded':
      minimumMs===null?'unproven':budgetMs<minimumMs?'requires a different approach':'within time budget, unproven'}
  })
  return {current,square,minimumMs,targets,approvalRequired:current>10,limit:'Same input, full timing boundary and quality checks required. No work is started.'}
}
