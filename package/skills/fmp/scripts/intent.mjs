// Frank Sharpe · MIT. Pass only validated records for the current profile.
// Keep references to the approved objects here. The matcher returns no content.
import {select,validate,profile} from './engine.mjs'
import {advise} from './advisor.mjs'
export function recall(prompt,cards,model='default'){
  profile(model)
  const active=[]
  for(const card of cards){
    if(card.profile!==model||!card.eligible)continue
    validate(card)
    active.push(card)
  }
  if(!active.length)return null
  const task=prompt.slice(0,32768).normalize('NFKC').toLowerCase()
  const lessons=active.map(c=>({tags:c.tags.slice().sort().join(' '),lesson:c.lesson.toLowerCase()}))
  const {matches,other}=advise(44,JSON.stringify({task,lessons,local:model==='default'}))
  if(matches.length>1)return null
  if(matches.length===1)return active[matches[0]]
  return select(prompt,other.map(i=>active[i]),model)
}
