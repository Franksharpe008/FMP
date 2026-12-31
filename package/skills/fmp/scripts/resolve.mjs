// Frank Sharpe • MIT. Independent validation for small, explicit data contracts.
import {restartFlags} from './engine.mjs'
import {isDeepStrictEqual} from 'node:util'
const need=(ok,m)=>{if(!ok) throw Error(m)}
const has=(x,k)=>Object.hasOwn(x,k)
const dict=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
function shape(x,keys){
 need(dict(x)&&Object.keys(x).length===keys.length&&keys.every(k=>has(x,k)),'Unexpected or missing fields.')
}
const word=x=>typeof x==='string'&&x.trim().length>0&&x.length<=512&&!/[\p{Cc}\p{Cf}\p{Cs}]/u.test(x)
const integer=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12
const list=x=>Array.isArray(x)&&x.length<=10000&&Object.keys(x).length===x.length
function rows(xs,last){
 need(list(xs)&&xs.every(x=>list(x)&&x.length===3&&word(x[0])&&word(x[1])&&last(x[2])),'Invalid records.')
 const ids=new Set(xs.map(x=>x[0]))
 need(ids.size===xs.length,'Ambiguous duplicate ID.')
 return ids
}
const rules={
 files(d){
  shape(d,['names','extension'])
  need(list(d.names)&&d.names.every(word)&&typeof d.extension==='string'&&/^[a-zA-Z0-9]{1,20}$/.test(d.extension),'Invalid extension or names.')
  const suffix='.'+d.extension.toLowerCase()
  const a=d.names.filter(x=>x.toLowerCase().endsWith(suffix))
  const b=d.names.filter(x=>x.includes('.')&&x.split('.').at(-1).toLowerCase()===suffix.slice(1))
  return [a,b]
 },
 stale(d){
  shape(d,['rows','run','version'])
  rows(d.rows,word)
  need(word(d.run)&&word(d.version),'Missing run or version.')
  const flags=d.rows.length?restartFlags(d.rows.map(([,run,version])=>[d.run,d.version,run,version])):[]
  return [d.rows.filter((_,i)=>flags[i]).map(x=>x[0]),d.rows.flatMap(([id,r,v])=>r===d.run&&v===d.version?[]:[id])]
 },
 prices(d){
  shape(d,['rows','old','new','region','protected'])
  const ids=rows(d.rows,integer)
  need(integer(d.old)&&integer(d.new)&&word(d.region)&&list(d.protected)&&d.protected.every(x=>ids.has(x)),'Check the amounts, region and protected IDs.')
  const frozen=new Set(d.protected)
  need(frozen.size===d.protected.length,'Duplicate exception.')
  const a=d.rows.map(([id,r,p])=>!frozen.has(id)&&r===d.region&&p===d.old?d.new:p)
  const b=new Map(d.rows.map(([id,r,p])=>[id,r!==d.region||p!==d.old?p:d.new]))
  for(const [id,,p] of d.rows)if(frozen.has(id))b.set(id,p)
  return [a,d.rows.map(([id])=>b.get(id))]
 },
 frames(d){
  shape(d,['first','last','step'])
  const {first,last,step}=d
  need([first,last,step].every(integer)&&step>0&&last>=first,'Use an inclusive ascending range and positive step.')
  const count=Math.floor((last-first)/step)+1
  const exact=Number((BigInt(last)-BigInt(first)+BigInt(step))/BigInt(step))
  return [count,exact]
 }
}
export const guidance='Check each field once. Match the last suffix. A result is current only when both run and version match. Protect exceptions before replacing. Count the first sample.'
export function resolveWork(request){
 const supplied=dict(request)&&has(request,'candidate')
 shape(request,supplied?['input','candidate']:['input'])
 const {input,candidate}=request
 need(dict(input)&&Object.keys(input).length&&Object.keys(input).every(k=>has(rules,k)),'Unsupported input. Use files, stale, prices or frames.')
 const answer={},kept=[],repaired=[]
 const discarded=supplied&&(!dict(candidate)||Object.keys(candidate).some(k=>!has(input,k)))
 for(const [key,value] of Object.entries(input)){
  const [computed,independent]=rules[key](value)
  need(isDeepStrictEqual(computed,independent),'Independent checks disagree. Review required.')
  const agrees=dict(candidate)&&has(candidate,key)&&isDeepStrictEqual(candidate[key],independent)
  if(supplied)(agrees?kept:repaired).push(key)
  answer[key]=agrees?candidate[key]:computed
 }
 return {state:'checked',source:!supplied?'local':repaired.length||discarded?'recovery':'agreed',kept,repaired,discarded,answer}
}
