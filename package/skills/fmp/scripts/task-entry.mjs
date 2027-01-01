// FMP · Frank Sharpe · MIT. Local suggestions only. Never interpolate task text.
import {coordinate} from './team-advice.mjs'
import {memoryPolicy as policy} from './memory-port.mjs'
import {advise} from './advisor.mjs'
import {skipEntry} from './creative.mjs'
export const marker='FMP entry · '
const clean=s=>s.trim().replace(/\s+/gu,' ')
export const recommend=task=>guide('recommend',task)
export const withSkills=(task,skills,team)=>guide('direct',{task,skills,team})
export function guide(mode,x){
  const partners=mode==='partners'||mode==='direct',raw=partners?x?.task:x
  const size=typeof raw==='string'?raw.length:0
  const limit=mode==='direct'||mode==='recommend'?32768:8192
  const task=size&&size<=limit?clean(raw):''
  const normalized=clean(task.normalize('NFKC')),folded=normalized.toLowerCase()
  if(mode==='recommend')return advise(40,JSON.stringify({task,normalized,text:folded}),131072)
  if(!partners)return policy(147,{mode,size,task,normalized,folded},131072)
  const {skills,team}=x??{}
  const labels=Array.isArray(skills)&&skills.length<=256?skills.map(s=>typeof s==='string'&&s.length<=200?s:''):null
  const keys=mode==='partners'?Object.keys(x??{}).slice(0,4):undefined
  const plan=policy(501,{size,task,normalized,folded,keys,skills:labels},262144)
  if(team&&!plan.hold)plan.hold=coordinate(plan.decision,team)
  return policy(650,{...plan,supplied:!!team},262144)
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
