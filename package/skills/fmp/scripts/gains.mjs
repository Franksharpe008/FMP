// Frank Sharpe · First Move Protocol · MIT
import {pairedGain,stableJSON} from './engine.mjs'
const need=(ok,m)=>{if(!ok)throw Error(m)}
const label=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9._:-]{0,95}$/i.test(x)
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
function shape(v,keys){
  need(obj(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)),'Missing or unknown evidence fields')
}
const reasons=new Map([[-4,'unusable timing'],[-2,'incorrect output'],[-1,'slower'],[0,'no clear gain'],[1,'accuracy'],[2,'speed']])

// This measures a declared scope only. No choice of winner across mismatched rows.
export function gains(data){
  shape(data,['scope','roster','repeats','observations'])
  const {scope,roster,repeats,observations}=data
  need(label(scope),'Name one benchmark scope')
  need(Number.isInteger(repeats)&&repeats>=3&&repeats<=32,'Use 3–32 paired trials')
  need(Array.isArray(roster)&&roster.length>=4&&roster.length<=256,'Register 4–256 inputs')
  const cases=new Map(),inputs=new Set()
  let reserved=0
  for(const c of roster){
    shape(c,['id','input','expected','reserved'])
    const key=stableJSON(c.input)
    need(label(c.id)&&!cases.has(c.id)&&!inputs.has(key)&&typeof c.reserved==='boolean','Invalid or repeated case')
    inputs.add(key)
    if(c.reserved)reserved++
    cases.set(c.id,{input:key,expected:stableJSON(c.expected),rows:new Map()})
  }
  need(reserved>0&&roster.length-reserved>=3,'Keep three development inputs and at least one reserved input')
  const total=roster.length*repeats
  need(Array.isArray(observations)&&observations.length<=total,'Invalid observation count')
  for(const r of observations){
    shape(r,['id','input','repeat','before','after','beforeMs','afterMs'])
    const c=cases.get(r.id)
    need(c&&c.input===stableJSON(r.input)&&Number.isInteger(r.repeat)&&r.repeat>0&&r.repeat<=repeats&&!c.rows.has(r.repeat),'Unknown, changed or duplicate observation')
    const beforeOK=stableJSON(r.before)===c.expected,afterOK=stableJSON(r.after)===c.expected
    const code=pairedGain(beforeOK,afterOK,r.beforeMs,r.afterMs)
    const ratio=beforeOK&&afterOK&&code!==-4?r.beforeMs/r.afterMs:null
    c.rows.set(r.repeat,{id:r.id,repeat:r.repeat,beforeOK,afterOK,reason:reasons.get(code),gain:code>0,ratio})
  }
  const rows=[]
  for(const [id,c] of cases)for(let repeat=1;repeat<=repeats;repeat++)
    rows.push(c.rows.get(repeat)??{id,repeat,reason:'missing',gain:false,ratio:null})
  const count=f=>rows.filter(f).length
  const wins=count(r=>r.gain),all=total===wins
  const state=all?'checked':'review'
  const reasonsByCount={}
  for(const r of rows)reasonsByCount[r.reason]=(reasonsByCount[r.reason]??0)+1
  const issues=rows.filter(r=>!r.gain)
  return {scope,state,total,wins,allObservedGained:all,atLeastDouble:count(r=>r.ratio>=2),atLeastTen:count(r=>r.ratio>=10),
    reasons:reasonsByCount,issues,
    next:all?'Preserve the baseline and verify the next independent workload.':'Keep the current baseline. Investigate '+issues[0].id+' ('+issues[0].reason+') and test again.',
    limit:'Only the registered inputs and supplied observations. Verify scope, timing and expected results independently.'}
}

// Existing Everything RSI trial format. A positive aggregate alone is insufficient.
export function gainsForTrial(trial){
  const {cases,fresh}=trial
  const repeats=cases[0].runs.length
  if(!fresh||repeats<3||cases.length<3)return {state:'review',allObservedGained:false,
    next:'Measure at least three pairs per input with a distinct reserved input before claiming consistent gains.'}
  const all=[...cases,fresh]
  const roster=all.map(({id,input,expected},i)=>({id,input,expected,reserved:i===cases.length}))
  const observations=all.flatMap(({id,input,runs})=>runs.map(({before,after,beforeMs,afterMs},i)=>
    ({id,input,repeat:i+1,before,after,beforeMs,afterMs})))
  return gains({scope:trial.id,roster,repeats,observations})
}
