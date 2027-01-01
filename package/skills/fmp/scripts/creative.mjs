// First Motion Protocol · Frank Sharpe · MIT
import {advise} from './advisor.mjs'
import {creativeReview,creativePairs} from './engine.mjs'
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
  const fields=axes.map(k=>{
    const value=x[k]
    need(typeof value==='string' && value.length<=300,'Each entry needs an idea, structure and mechanism')
    const terms=new Set(words(value))
    need(terms.size>0,'Empty creative dimension')
    return terms
  })
  if(excerpt!==undefined)need(valid(excerpt,4096),'Use a short, nonempty excerpt')
  return {idea,structure,mechanism,excerpt,fields,text:excerpt===undefined?[]:words(excerpt),pairs:new WeakMap()}
}
function compare(a,b,stats,match){
  let pair=a.pairs.get(b)
  if(pair){stats.reused++;return pair}
  stats.evaluated++
  const bits=match(a,b)
  pair={mask:bits&7,sameText:Boolean(bits&8)}
  a.pairs.set(b,pair)
  b.pairs.set(a,pair)
  return pair
}
export function comparator(){
  let previous=new Map(),metrics={}
  function check(input){
    const {references=[],directions,locked=[],brief}=input
    need(valid(brief,2000),'Supply a brief')
    need(Array.isArray(references)&&references.length<=48,'Use at most 48 prior examples')
    need(Array.isArray(directions)&&directions.length>=1&&directions.length<=12,'Use 1–12 proposed directions')
    need(Array.isArray(locked)&&new Set(locked).size===locked.length&&locked.every(x=>axes.includes(x)),'Unknown or repeated locked dimension')
    need(locked.every(k=>valid(input.required?.[k])),'Give required values for locked dimensions')
    const open=axes.filter(k=>!locked.includes(k)),current=new Map(),all=[...references,...directions]
    const allowed=axes.reduce((m,k,i)=>open.includes(k)?m|(1<<i):m,0)
    const stats={evaluated:0,reused:0}
    for(const x of all){
      need(x&&typeof x.id==='string'&&/^[a-z0-9][a-z0-9_-]{0,59}$/i.test(x.id)&&!current.has(x.id),'Use distinct short IDs')
      current.set(x.id,point(x,previous.get(x.id)))
    }
    const match=creativePairs()
    const required=locked.length?{fields:axes.map(k=>new Set(locked.includes(k)?words(input.required[k]):[])),text:[]}:null
    const rows=directions.map(d=>{
      need(d.fitsBrief===undefined||typeof d.fitsBrief==='boolean','fitsBrief must be true, false or omitted')
      const issues=[],reasons=[],a=current.get(d.id)
      if(!references.length)reasons.push('No prior work supplied')
      if(open.length<2)reasons.push('Too few free dimensions')
      if(d.fitsBrief!==true)reasons.push(d.fitsBrief===false?'Fails the brief':'Brief fit needs review')
      const kept=required?match(a,required):0
      const missingLock=locked.filter(k=>!(kept&(1<<axes.indexOf(k))))
      if(missingLock.length)reasons.push('Check required '+missingLock.join(', '))
      let revise=creativeReview(open.length,0,false,d.fitsBrief)==='revise'
      for(let i=0;i<all.length;i++){
        const x=all[i]
        if(x===d)continue
        const {mask,sameText}=compare(a,current.get(x.id),stats,match)
        const hits=mask&allowed
        const count=(hits&1)+((hits>>1)&1)+(hits>>2)
        if(creativeReview(open.length,count,sameText,true)==='revise'){
          issues.push({with:x.id,kind:i<references.length?'prior work':'alternative',
            shared:axes.filter((k,j)=>hits&(1<<j)),repeatedExcerpt:sameText})
          revise=true
        }
      }
      return {id:d.id,status:revise?'revise':reasons.length?'review':'no overlap flagged',reasons,issues}
    })
    previous=current
    metrics=stats
    return {comparedWith:references.length,freeDimensions:open,rows,
      limit:'Local comparison of supplied descriptions and optional excerpts. No global originality, rights or quality determination.'}
  }
  check.stats=()=>({...metrics})
  return check
}
export const originality=input=>comparator()(input)
