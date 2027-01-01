// FMP · Frank Sharpe · MIT. Local suggestions only. Never interpolate task text.
import {advise} from './advisor.mjs'
import {coordinate} from './team-advice.mjs'
import {matchSkills} from './specialists.mjs'
import {suggest} from './entry.mjs'
import {inspire,inspirationCue,skipEntry} from './creative.mjs'
export const marker='FMP entry · '
export function recommend(raw){
  if(typeof raw!=='string'||raw.length>32768)return suggest('')
  const task=raw.trim().replace(/\s+/g,' ')
  const decision=suggest(task)
  const match=decision.choice??(decision.options.length===1?decision.options[0]:null)
  if(match?.name!=='inspire')return decision
  const plan=inspire(task)
  if(plan.scope==='explore'&&/\b(?:brainstorm(?:ing)?|ideate)\b/i.test(task)){
    const proposal=advise(4,task)
    if(proposal.mode==='explore')plan.brainstorm=proposal
  }
  const cue=marker+'inspire · '+plan.domain+'. '+inspirationCue(plan)
  return {...decision,inspiration:{...plan,cue},coordination:coordinate(plan)}
}
export function withSkills(task,skills,team){
  const d=recommend(task)
  const matches=matchSkills(d.inspiration?.specialties??[],skills)
  const ambiguous=d.options.length>1||(!d.inspiration&&!d.choice)||skipEntry(task)
  if(ambiguous)return {...d,matches,coordination:{mode:'hold',why:'No single task selected.',jobs:[],permission:false}}
  return {...d,matches,coordination:coordinate(d.inspiration,team)}
}
// Local diagnostics do not claim an adapter ran, record a prompt or change the JSON contract.
export function shortRoute(raw,decision=recommend(raw)){
  const {choice,options,inspiration}=decision
  const state=skipEntry(raw.replace(/\s+/g,' '))?'skipped (opt-out or retrospective)':
    inspiration?'inspire · '+inspiration.domain+' · references/originality.md':
    choice?choice.name+' · '+choice.guide:
    options.length>1?'choices · '+options.map(o=>o.name).join(', '):
    options.length?'held · confirm scope':'no match'
  return 'FMP local · '+state+'. Guidance only. Host delivery unknown.'
}
export function entry(raw){
  const {choice,options,inspiration}=recommend(raw)
  if(inspiration)return inspiration.cue
  if(options.length>1)return marker+'choices · '+options.map(o=>o.name).join(', ')+'. Confirm scope first. No action taken.'
  if(!choice)return ''
  if(choice.name==='find')return marker+'find · Start with references/capabilities.md and references/entry.md. For a review, separate documented features from observed checks. Guidance only.'
  if(choice.name==='dev status'&&/\b(?:review|inspect|audit|look over)\b/i.test(raw))return marker+'dev status · For code review, check the intended behavior, changes and regression evidence. Read references/development.md. Guidance only.'
  return marker+choice.name+' · '+choice.purpose+' Guide: '+choice.guide+'. Check scope, permissions and results. Guidance only.'
}
