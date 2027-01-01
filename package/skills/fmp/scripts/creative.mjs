// First Motion Protocol · Frank Sharpe · MIT
import {advise,shopCall} from './advisor.mjs'
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const axes=['idea','structure','mechanism']
// The host provides Unicode compatibility normalization for all client input.
export {skipEntry} from './creative-intent.mjs'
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
// A comparison session owns its own previous revision. No disk or global cache.
// Only immutable text features survive across revisions, never verdicts or requirements.
function point(x,prev){
  const {idea,structure,mechanism,excerpt}=x
  if(prev && prev.idea===idea && prev.structure===structure && prev.mechanism===mechanism &&
      prev.excerpt===excerpt)return prev
  const terms={}
  for(const key of axes){
    need(valid(x[key]),'Enter a short description for each dimension')
    terms[key]=words(x[key])
  }
  if(excerpt!==undefined)need(valid(excerpt,4096),'Use a short, nonempty excerpt')
  terms.excerpt=excerpt===undefined?[]:words(excerpt)
  return {idea,structure,mechanism,excerpt,terms,pairs:new WeakMap()}
}

// Preserve the host's Unicode normalization and only memoize exact pairs of
// immutable descriptions in this session. Never accept user-supplied masks.
function prepare(input,previous){
  const {references=[],directions,locked=[],brief}=input
  need(valid(brief,2000),'Supply a brief')
  need(Array.isArray(references)&&references.length<=48,'Use at most 48 prior examples')
  need(Array.isArray(directions)&&directions.length>=1&&directions.length<=12,'Use 1–12 proposed directions')
  need(Array.isArray(locked)&&locked.length<=3&&locked.every(k=>axes.includes(k)&&valid(input.required?.[k])),'Check the locked dimensions')
  const constraints={excerpt:[]}
  for(const k of axes)constraints[k]=locked.includes(k)?words(input.required[k]):[]
  const all=[...references,...directions]
  const names=all.map(x=>x.id)
  need(names.every(n=>typeof n==='string'&&n.length<=60),'Use distinct short IDs')
  const points=all.map(x=>point(x,previous.get(x.id)))
  const current=points.slice(references.length)
  const fit=directions.map(({fitsBrief:x})=>{
    need(x===undefined||typeof x==='boolean','fitsBrief must be true, false or omitted')
    return x===undefined?-1:Number(x)
  })
  const packet={names,points:points.map(x=>x.terms),fit,constraints,locked,
    previous:current.map(a=>points.map(b=>a.pairs.get(b)??-1))}
  return {points,current,packet}
}
export function comparator(){
  let previous=new Map(),metrics={}
  function check(input){
    const {points,current,packet}=prepare(input,previous)
    const {result,work,pairs}=shopCall(11,JSON.stringify(packet))
    for(const [i,a] of current.entries())for(const [j,b] of points.entries()){
      if(a===b)continue
      a.pairs.set(b,pairs[i][j])
      b.pairs.set(a,pairs[i][j])
    }
    previous=new Map(points.map((point,i)=>[packet.names[i],point]))
    metrics=work
    return result
  }
  check.stats=()=>({...metrics})
  return check
}
export const originality=input=>comparator()(input)
