// Frank Sharpe · MIT. The host supplies Unicode facts and keeps approved objects.
import {advise} from './advisor.mjs'
import {memoryPolicy as check} from './memory-port.mjs'

export const label=x=>typeof x==='string'&&x.length<=64&&x.isWellFormed()?x:''
export function profile(x='default'){
  if(!advise(105,label(x)))throw Error('Use a short model profile without spaces')
  return x
}
const fold=s=>s.normalize('NFKC').toLowerCase()
export function facts(c,recall=false){
  const s=typeof c?.lesson==='string'?c.lesson:''
  const tag=t=>typeof t==='string'&&t.length<=40&&fold(t)===t&&/^[\p{L}\p{N}]+$/u.test(t)?t:''
  return {id:label(c?.id),profile:c?.profile===undefined?'default':label(c.profile),
    size:s.length,trimmed:/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(s)?0:s.trim().length,
    tags:Array.isArray(c?.tags)&&c.tags.length<=8?Array.from(c.tags,tag):[],
    intent:recall&&s.length<=280?s.toLowerCase().toWellFormed():undefined}
}
export function validate(card){
  check(106,{mode:'validate',cards:[facts(card)]})
}
export function query(prompt){
  const task=fold(prompt.slice(0,32768))
  return {task:task.toWellFormed(),terms:task.match(/[\p{L}\p{N}]+/gu)??[]}
}
export function choose(mode,prompt,cards,model,limit=1){
  profile(model)
  const active=[]
  for(const c of cards)if(c.profile===model&&(mode==='focus'?c.eligible===true:c.eligible))active.push(c)
  if(mode==='recall'&&!active.length)return []
  const recall=mode==='recall',{task,terms}=query(prompt)
  const picked=check(106,{mode,model,limit,terms,task:recall?task:undefined,cards:active.map(c=>facts(c,recall))})
  return picked.map(i=>active[i])
}
export function recall(prompt,cards,model='default'){
  return choose('recall',prompt,cards,model)[0]??null
}
