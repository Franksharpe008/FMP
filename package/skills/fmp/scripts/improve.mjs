// Frank Sharpe · MIT. Counterfactuals are supplied as data, never executed.
import {advise} from './advisor.mjs'
import {assess,digest,profile,stableJSON} from './engine.mjs'
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const signature=t=>digest(stableJSON([profile(t.profile),t.id,t.tags,t.project??null,t.environment??null,t.evaluator??null,
  [...t.cases,t.fresh].map(x=>[x.id,x.input,x.expected,x.runs.length])]))
const stamp=(all,side)=>digest(stableJSON(all.map(c=>c.runs.map(r=>[r[side],r[side+'Ms']??null]))))
// Preserve arbitrary JSON values and digest order at the host boundary.
// Only the measured times, checks and identity of each round cross it.
function evidence(trial){
  need(trial?.fresh,'Reserve an extra input for every round')
  const card=assess(trial),all=[...trial.cases,trial.fresh]
  const cases=all.map(({id,expected,runs})=>({id,broken:runs.some(r=>stableJSON(r.after)!==stableJSON(expected)),
    before:runs.map(r=>r.beforeMs),after:runs.map(r=>r.afterMs)}))
  return {rubric:signature(trial),before:stamp(all,'before'),after:stamp(all,'after'),eligible:card.eligible,
    fresh:card.evidence.freshPassed===true,decision:card.decision,approval:card.approval,cases}
}
export function improve(trials){
  need(Array.isArray(trials)&&trials.length>=1&&trials.length<=24,'Give 1–24 evidence files in measured order')
  const rows=[]
  let pending
  for(const trial of trials){
    try{rows.push(evidence(trial))}catch(error){pending=error;break}
  }
  // A broken later file must not mask a stale earlier baseline.
  const report=rows.length?advise(102,JSON.stringify(rows),524288):null
  need(!report?.error,report?.error)
  if(pending)throw pending
  // Infinity is distinct from a missing measurement in direct JS calls.
  for(const row of [report,...report.rounds])for(const key of ['baselineMs','retainedMs','candidateMs']){
    if(row[key]===-1)row[key]=Infinity
  }
  if(report.timeRatio===null&&report.baselineMs&&report.retainedMs)report.timeRatio=report.baselineMs/report.retainedMs
  return report
}
