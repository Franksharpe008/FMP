// First Motion Protocol · Frank Sharpe · MIT
import {shopCall} from './advisor.mjs'

// Refuse lossy evidence at the host boundary. An absent or invalid time is
// a failed observation and must remain in the denominator.
export function gains(data){
  const rows=new Set(Array.isArray(data?.observations)?data.observations:[])
  const text=JSON.stringify(data,function(k,value){
    if((k==='beforeMs'||k==='afterMs')&&rows.has(this)&&!Number.isFinite(value))return null
    if(['undefined','function','symbol'].includes(typeof value)||typeof value==='number'&&!Number.isFinite(value))
      throw Error('Expected a JSON result')
    return value
  })
  return shopCall(9,text)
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
