// FMP · Frank Sharpe · MIT. Capability matching only. No installs, secrets or host I/O.
import {advise} from './advisor.mjs'
export function needs(field,text,audible){
  return advise(16,JSON.stringify({field,text,audible:Boolean(audible)}))
}
// The host can provide short, approved capability labels. Return indices only.
// Never prefer a competing skill merely because it is listed first.
export function matchSkills(specialties,skills){
  if(!Array.isArray(skills)||skills.length>256||!skills.every(s=>typeof s==='string'&&s.trim()&&s.length<=200))throw Error('Expected up to 256 short skill labels')
  return advise(9,JSON.stringify({specialties,skills}),65536)
}

export function guidance(specialties){
  return advise(19,JSON.stringify(specialties),65536)
}
