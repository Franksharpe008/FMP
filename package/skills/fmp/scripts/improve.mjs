// Frank Sharpe · MIT. Counterfactuals are supplied as data, never executed.
import {assess,digest,profile,stableJSON} from './engine.mjs'
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const median=xs=>{
  const sorted=[...xs].sort((a,b)=>a-b),i=sorted.length>>1
  return sorted.length%2?sorted[i]:(sorted[i-1]+sorted[i])/2
}
const signature=t=>digest(stableJSON([profile(t.profile),t.id,t.tags,t.project??null,t.environment??null,t.evaluator??null,
  [...t.cases,t.fresh].map(x=>[x.id,x.input,x.expected,x.runs.length])]))
const stamp=(all,side)=>digest(stableJSON(all.map(c=>c.runs.map(r=>[r[side],r[side+'Ms']??null]))))
const sumMedian=(all,side)=>{
  const times=all.map(c=>c.runs.map(r=>r[side+'Ms']))
  return times.flat().every(t=>Number.isFinite(t)&&t>0)?times.reduce((t,x)=>t+median(x),0):null
}
export function improve(trials){
  need(Array.isArray(trials)&&trials.length>=1&&trials.length<=24,'Give 1–24 evidence files in measured order')
  let rubric,head,initial,now,champion=0,stalled=0
  const rounds=[]
  for(const [i,trial] of trials.entries()){
    need(trial?.fresh,'Reserve an extra input for every round')
    const card=assess(trial)
    const all=[...trial.cases,trial.fresh],before=stamp(all,'before')
    if(i===0){
      rubric=signature(trial);head=before;initial=now=sumMedian(all,'before')
    }
    need(signature(trial)===rubric,'Keep the same task, profile, cases, expected values and run counts, project, environment and evaluator')
    need(before===head,'Stale baseline. Use the retained outputs and timings as the next before values')
    const previous=champion, candidate=sumMedian(all,'after')
    let keep=card.eligible&&card.evidence.freshPassed===true,reason=card.decision
    if(keep&&reason==='speed improved'&&(!candidate||!now||candidate>=now)){
      keep=false;reason='total median time did not improve'
    }
    if(keep){
      head=stamp(all,'after');champion=i+1;now=candidate;stalled=0
    } else stalled++
    const broken=all.filter(x=>x.runs.some(r=>stableJSON(r.after)!==stableJSON(x.expected))).map(x=>x.id)
    rounds.push({round:i+1,comparedTo:previous,keep,reason,broken,retained:champion,
      candidateMs:candidate,retainedMs:now,approval:keep?card.approval:null})
  }
  const last=rounds.at(-1)
  const next=stalled>=2?'Pause. Revisit the failing check or bottleneck before collecting another round.':
    last.broken.length?'Repair failed cases. Use the retained result as the baseline.':
    !last.keep?'Keep the current result. Test a different mechanism.':
    'Check a new independent input before adopting. Use the retained result for the next comparison.'
  return {rounds,retainedRound:champion,baselineMs:initial,retainedMs:now,
    timeRatio:initial&&now?initial/now:null,consecutiveMisses:stalled,next,
    limit:'Sum of per-case medians including the reserved input. No adoption, changed files or model training.'}
}
