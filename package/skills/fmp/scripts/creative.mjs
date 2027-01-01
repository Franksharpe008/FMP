// First Motion Protocol · Frank Sharpe · MIT
import {advise,shopCall,need} from './advisor.mjs'
const axes=['idea','structure','mechanism']
// The host provides Unicode compatibility normalization for all client input.
export function skipEntry(text){return advise(0,text)}
export function inspire(brief,variation=0,entry=false){
  need(typeof brief==='string' && brief.trim().length>0 && brief.length<=32768,'Give a short creative brief via stdin')
  need(Number.isInteger(variation)&&variation>=0&&variation<10000,'Variation must be an integer from 0 to 9999')
  const text=brief.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ')
  return advise(entry?17:14,JSON.stringify({text,variation}),65536)
}
export function creativeContext(text){
  if(typeof text!=='string'||text.length>32768)return ''
  return advise(22,text.normalize('NFKC'))
}
export function inspirationCue(plan){return advise(21,JSON.stringify(plan))}
const words=s=>s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]
function valid(v,max=300) {
  return typeof v==='string' && v.length<=max && words(v).length>0
}
// A comparison session retains only its last successful revision.
export function comparator(){
  let prior=new Map(),cache={},metrics={}
  function check(input){
    const {references=[],directions,locked=[],brief}=input
    need(valid(brief,2000),'Supply a brief')
    need(Array.isArray(references)&&references.length<=48,'Use at most 48 prior examples')
    need(Array.isArray(directions)&&directions.length>=1&&directions.length<=12,'Use 1–12 proposed directions')
    need(Array.isArray(locked)&&locked.length<=3,'Check the locked dimensions')
    const rules=Array.prototype.map.call(locked,key=>{
      need(axes.includes(key)&&valid(input.required?.[key]),'Check the locked dimensions')
      return {key,terms:words(input.required[key])}
    })
    const saved=new Map()
    const points=[...references,...directions].map((x,i)=>{
      const id=x.id,old=prior.get(id)
      const fields=[x.idea,x.structure,x.mechanism],excerpt=x.excerpt
      if(excerpt!==undefined)fields.push(excerpt)
      const match=old&&old.fields.length===fields.length&&fields.every((v,j)=>old.fields[j]===v)
      // An empty list marks an invalid field. An omitted excerpt has no slot.
      const terms=match?old.terms:fields.map((v,j)=>
        typeof v==='string'&&v.length<=(j===3?4096:300)?words(v):[])
      saved.set(id,{terms,fields,slot:i+1})
      const name=typeof id==='string'&&id.length<=60?(id.isWellFormed()?id:''):null
      return {id:name,terms,link:match?old.slot:0}
    })
    const fit=directions.map(({fitsBrief:v})=>v===undefined?-1:typeof v==='boolean'?+v:2)
    const next=shopCall(1040,JSON.stringify({points,rules,fit,cache}))
    need(!next.error,next.error)
    prior=saved
    metrics=next.work
    cache=next.cache
    return next.result
  }
  check.stats=()=>({...metrics})
  return check
}
export const originality=input=>comparator()(input)
