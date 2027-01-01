// FMP · Frank Sharpe · MIT. Local suggestions only. Never interpolate task text.
import {wireQueue} from './ready.mjs'
import {receiveBatch} from './readiness.mjs'
import {memoryPolicy as policy} from './memory-port.mjs'
import {advise} from './advisor.mjs'
import {skipEntry} from './creative.mjs'
export const marker='FMP entry · '
const clean=s=>s.trim().replace(/\s+/gu,' ')
export function taskWords(raw){
  const task=clean(raw),normalized=clean(task.normalize('NFKC'))
  return {task,normalized,text:normalized.toLowerCase()}
}
export const recommend=task=>guide('recommend',task)
export const withSkills=(task,skills,team)=>guide('direct',{task,skills,team})
export function guide(mode,x){
  const partners=mode==='partners'||mode==='direct',raw=partners?x?.task:x
  const size=typeof raw==='string'?raw.length:0
  const limit=mode==='direct'||mode==='recommend'?32768:8192
  const words=taskWords(size&&size<=limit?raw:'')
  if(mode==='recommend')return advise(40,JSON.stringify(words),131072)
  const {task,normalized,text:folded}=words
  if(!partners)return policy(147,{mode,size,task,normalized,folded},131072)
  const {skills,team}=x??{}
  const labels=Array.isArray(skills)&&skills.length<=256?skills.map(s=>typeof s==='string'&&s.length<=200?s:''):null
  const keys=mode==='partners'?Object.keys(x??{}).slice(0,4):undefined
  const plan=policy(team?1062:1061,{size,task,normalized,folded,keys,skills:labels},262144)
  if(!Object.hasOwn(plan,'decision'))return plan
  let facts
  const invalid=()=>{throw Error('Invalid coordination facts')}
  if(typeof team!=='object'||Array.isArray(team)||Object.keys(team).some(k=>!['queue','evidence','slots','overheadMs','overlapMs','worker'].includes(k)))invalid()
  const states=team.evidence===undefined?[]:receiveBatch(team.evidence).results.map(r=>r.state)
  const worker=team.worker===undefined?false:team.worker
  plan.hold=policy(850,{states,worker:typeof worker==='boolean'?worker:null})
  if(!plan.hold){
    const {slots,overheadMs,overlapMs}=team
    facts={queue:wireQueue(team.queue)}
    if([slots,overheadMs,overlapMs].every(x=>x!==undefined)){
      if(!Number.isSafeInteger(slots)||![overheadMs,overlapMs].every(Number.isFinite))invalid()
      Object.assign(facts,{slots,overheadMs,overlapMs})
    }
  }
  return policy(851,{plan,facts},262144)
}
// Local diagnostics do not claim an adapter ran, record a prompt or change the JSON contract.
export function shortRoute(raw,decision=recommend(raw)){
  return advise(42,JSON.stringify({decision,skip:skipEntry(raw.replace(/\s+/g,' '))}))
}
export function entry(raw){
  if(typeof raw!=='string'||raw.length>32768)return ''
  return promptCue(raw,24)
}
export function promptCue(raw,action){
  if(action!==24&&action!==382&&action!==383)return {}
  return advise(action,clean(raw.normalize('NFKC')))
}
