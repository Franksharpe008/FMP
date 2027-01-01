// Frank Sharpe • MIT. Independent validation for small, explicit data contracts.
import {memoryPolicy,need,exact,dict,validAmount} from './memory-port.mjs'
import {restartFlags} from './engine.mjs'
import {isDeepStrictEqual} from 'node:util'
const has=(x,k)=>Object.hasOwn(x,k)
export function shape(x,keys,message='Unexpected or missing fields.'){
 need(exact(x,keys),message)
}
export const word=x=>typeof x==='string'&&x.trim().length>0&&x.length<=512&&!/[\p{Cc}\p{Cf}\p{Cs}]/u.test(x)
const amount=x=>validAmount(x)?x:1e12+1
const list=x=>Array.isArray(x)&&x.length<=10000&&Object.keys(x).length===x.length
const fields={files:['names','extension'],stale:['rows','run','version'],prices:['rows','old','new','region','protected'],frames:['first','last','step']}
const width=Object.keys(fields).length+1
export const ruleNames=x=>dict(x)?Object.keys(x).slice(0,width).map(k=>has(fields,k)?k:''):null
function compute(kind,d){
 shape(d,fields[kind])
 const read=data=>memoryPolicy(101,{kind,...data},65536)
 if(kind==='frames')return read({values:[d.first,d.last,d.step].map(amount)})
 if(kind==='files'){
  need(list(d.names)&&typeof d.extension==='string'&&/^[a-zA-Z0-9]{1,20}$/.test(d.extension),'Invalid extension or names.')
  const names=Array.from(d.names,x=>word(x)?x.toLowerCase().slice(-21):'')
  return read({suffix:d.extension.toLowerCase(),names}).map(i=>d.names[i])
 }
 need(list(d.rows),'Invalid records.')
 const ids=new Map()
 function label(x){
  if(!word(x))return 0
  if(!ids.has(x))ids.set(x,ids.size+1)
  return ids.get(x)
 }
 const last=kind==='stale'?label:amount
 const rows=Array.from(d.rows,x=>list(x)&&x.length===3?[label(x[0]),label(x[1]),last(x[2])]:[])
 if(kind==='stale'){
  const flags=read({rows,values:[label(d.run),label(d.version)]})
  const check=rows.length?restartFlags(d.rows.map(([,run,version])=>[d.run,d.version,run,version])):[]
  need(isDeepStrictEqual(flags,check),'Independent checks disagree. Review required.')
  return d.rows.filter((_,i)=>flags[i]).map(x=>x[0])
 }
 const replace=read({rows,values:[amount(d.old),amount(d.new),label(d.region)],
  exceptions:list(d.protected)?Array.from(d.protected,label):[0]})
 return d.rows.map((row,i)=>replace[i]?d.new:row[2])
}
export const guidance='Check each field once. Match the last suffix. A result is current only when both run and version match. Protect exceptions before replacing. Count the first sample.'
export function resolveWork(request){
 const supplied=dict(request)&&has(request,'candidate')
 shape(request,supplied?['input','candidate']:['input'])
 const {input,candidate}=request
 need(dict(input)&&Object.keys(input).length&&Object.keys(input).every(k=>has(fields,k)),'Unsupported input. Use files, stale, prices or frames.')
 const answer={},matches=[]
 for(const [key,value] of Object.entries(input)){
  const computed=compute(key,value)
  const agrees=dict(candidate)&&has(candidate,key)&&isDeepStrictEqual(candidate[key],computed)
  if(agrees)matches.push(key)
  answer[key]=agrees?candidate[key]:computed
 }
 const facts={supplied,keys:Object.keys(input),proposed:ruleNames(candidate),matches}
 return {...memoryPolicy(233,facts),answer}
}
