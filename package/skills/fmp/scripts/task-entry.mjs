// FMP · Frank Sharpe · MIT. Local suggestions only. Never interpolate task text.
import {coordinate} from './team-advice.mjs'
import {matchSkills} from './specialists.mjs'
import {suggest} from './entry.mjs'
import {advise} from './advisor.mjs'
import {skipEntry} from './creative.mjs'
export const marker='FMP entry · '
export function recommend(raw){
  if(typeof raw!=='string'||raw.length>32768)return suggest('')
  const task=raw.trim().replace(/\s+/g,' ')
  const normalized=task.normalize('NFKC').trim().replace(/\s+/gu,' ')
  return advise(40,JSON.stringify({task,normalized,text:normalized.toLowerCase()}),131072)
}
export function withSkills(task,skills,team){
  const d=recommend(task)
  const matches=matchSkills(d.inspiration?.specialties??[],skills)
  const hold=advise(93,JSON.stringify({kind:'skills',decision:d,skip:typeof task!=='string'||task.length>32768||skipEntry(task)}))
  return {...d,matches,coordination:hold??coordinate(d.inspiration,team)}
}
// Local diagnostics do not claim an adapter ran, record a prompt or change the JSON contract.
export function shortRoute(raw,decision=recommend(raw)){
  return advise(42,JSON.stringify({decision,skip:skipEntry(raw.replace(/\s+/g,' '))}))
}
export function entry(raw){
  if(typeof raw!=='string'||raw.length>32768)return ''
  return advise(24,raw.normalize('NFKC').trim().replace(/\s+/gu,' '))
}
