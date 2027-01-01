// First Move Protocol · Frank Sharpe · MIT
// Bounded synthesis from examples. The interpreter never evaluates generated code.
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {advise} from './advisor.mjs'
import {assess,digest,profile,stableJSON} from './engine.mjs'
import {memoryDirectory,readPrivate,resume} from './continuity.mjs'
const need=(x,msg)=>{if(!x)throw Error(msg)}
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
const hash=x=>digest(stableJSON(x))
import makeMethods from './methods.cjs'
const {values,labels,valid,vocabulary,transform,search,probe,properties,ambiguity}=makeMethods(hash)
export {vocabulary,transform}
function policy(action,data){
 const result=advise(action,JSON.stringify(data))
 need(!result.error,result.error)
 return result
}
const recent=row=>row&&!row.retired&&Number.isFinite(row.time)&&row.time<=Date.now()&&Date.now()-row.time<7*86400000
// One direct link only. Never follow a filepath or a chain from a saved record.
function originStillValid(dir,method){
 if(!method.imported)return true
 const link=method.origin
 if(!link||typeof link.scope!=='string'||!/^[0-9a-f]{64}$/.test(link.scope)||typeof link.revision!=='string')return false
 const record=readPrivate(path.join(dir,'learned-'+link.scope+'.json'))
 if(!recent(record)||record.imported||record.scope!==link.scope||record.revision!==link.revision)return false
 const {checksum,...body}=record
 return checksum===hash(body)&&Array.isArray(record.program)&&same(method.program,record.program)
}
function context(root,spec,personProfile){
 const {project,person,work}=resume(root)
 const model=profile(personProfile||process.env.FMP_PROFILE||'default')
 const {family,version}=spec
 need(typeof family==='string'&&typeof version==='string','Give the task family and version')
 profile(family);profile(version)
 const guards=[person?.data?.preserve,work?.data?.preserve].filter(Boolean)
 const scope=hash(['synthesis-v1',project,model,family,version,person?.revision??null,work?.data?.goal??null,work?.data?.constraints??null,guards])
 const dir=memoryDirectory(),file=path.join(dir,'learned-'+scope+'.json')
 const prior=readPrivate(file)
 if(prior){
  const {checksum,...contents}=prior
  need(hash(contents)===checksum&&prior.scope===scope&&typeof prior.revision==='string'&&
   Number.isFinite(prior.time)&&Array.isArray(prior.seen)&&prior.seen.length<=160,'Invalid stored method')
  valid(prior.program)
 }
 const {banned,closed}=policy(61,{guards,state:work?.data?.state,program:prior?.program})
 const active=recent(prior)&&originStillValid(dir,prior)?prior:null
 return {file,scope,model,prior,active,banned:new Set(banned),closed}
}
function save(ctx,body){
 const {file,scope,prior}=ctx
 const lock=file+'.lock',tmp=path.join(lock,'new')
 try{fs.mkdirSync(lock,{mode:0o700})}catch{throw Error('Method busy. Reload the current revision.')}
 try{
  need(readPrivate(file)?.revision===prior?.revision,'Newer method retained')
  need(originStillValid(path.dirname(file),body),'Original method changed. Recheck the source profile.')
  const row={scope,revision:randomUUID(),time:Date.now(),...body}
  fs.writeFileSync(tmp,JSON.stringify({...row,checksum:hash(row)}),{flag:'wx',mode:0o600})
  fs.renameSync(tmp,file)
  return row.revision
 }finally{fs.rmSync(tmp,{force:true});fs.rmdirSync(lock)}
}
export function auditMethod(root,spec){
 const ctx=context(root,spec)
 need(ctx.active,'No current method')
 const checks=properties(spec.checks??ctx.active.checks)
 return policy(66,{checks,results:probe(ctx.active.program,checks)})
}
function evaluate(program,baseline,train,fresh){
 const trial=({input,expected},id)=>({id,input,expected,runs:[{before:transform(input,baseline),after:transform(input,program)}]})
 const held=fresh.map(r=>trial(r,'reserved'))
 const vote=assess({id:'local-synthesis',profile:'local',tags:['typed','transform'],lesson:'Validate a bounded sequence against exact examples.',
  cases:train.map((r,i)=>trial(r,'trial-'+i)),fresh:held[0]})
 return {vote,program:program.length,baseline:baseline.length,held:held.map(r=>same(r.runs[0].after,r.expected))}
}
export function discover(root,spec){
 const t=performance.now(),deadline=t+1200
 const ctx=context(root,spec)
 need(!ctx.closed,'Project paused for a decision or already satisfied')
 const {examples,holdout,fromProfile}=spec
 labels(examples,3);labels(holdout,2)
 const prior=ctx.active,all=[...examples,...holdout]
 const rows=all.map(r=>({input:hash(r.input),expected:hash(r.expected)}))
 const {seen,labelsByInput}=policy(62,{rows,prior})
 const baseline=valid(prior?.program??spec.baseline??[])
 if(spec.seedVersion!==undefined){
  profile(spec.seedVersion)
  need(spec.seedVersion!==spec.version&&!fromProfile,'Use a different seed revision and do not combine with transfer')
 }
 let source=null,found
 if(fromProfile!==undefined){
  need(typeof fromProfile==='string'&&fromProfile&&fromProfile!==ctx.model,'Use a distinct named source profile')
  source=context(root,spec,fromProfile).active
 }
 const history=policy(63,{transfer:fromProfile!==undefined,source,seen,banned:[...ctx.banned]})
 if(source)found={program:source.program,evaluated:0}
 else{
  const seed=spec.seedVersion?context(root,{...spec,version:spec.seedVersion}).active:null
  found=search(examples,ctx.banned,seed?.program,deadline)
  if(seed&&spec.compareSearch===true)found=policy(64,{warm:found,cold:search(examples,ctx.banned,null,deadline)})
 }
 const checks=policy(66,{checks:properties(spec.checks??source?.checks??prior?.checks??[]),
  required:[...(source?.checks??[]),...(prior?.checks??[])]})
 const result={...found,stored:false,imported:!!source}
 if(!found.program)return result
 const trial=evaluate(found.program,baseline,examples,holdout)
 const probes=probe(found.program,checks)
 const {evidence,inspect,keep,reason}=policy(65,{...trial,probes,seen,previous:ctx.prior,active:!!prior,history:history.length})
 Object.assign(result,{evidence,probes,elapsedMs:performance.now()-t})
 if(inspect)result.openQuestion=ambiguity(found.program,ctx.banned,all,checks)
 if(!keep)return {...result,reason}
 const current=context(root,spec)
 need(!current.closed&&current.scope===ctx.scope,'Scope changed during evaluation')
 const origin=source?{origin:{scope:source.scope,revision:source.revision}}:{}
 save(ctx,{program:found.program,seen:history,imported:!!source,...origin,checks,labelsByInput})
 return {...result,stored:true,elapsedMs:performance.now()-t,reason}
}
export function useMethod(root,spec){
 const ctx=context(root,spec)
 need(ctx.active&&!ctx.closed,'No active method for this context')
 const answer=transform(spec.input,ctx.active.program)
 if(!Object.hasOwn(spec,'expected'))return {answer,verified:false,source:'candidate only'}
 const ok=same(answer,values(spec.expected,4096))
 if(!ok){
  save(ctx,{program:[],seen:[...new Set([...ctx.active.seen,hash(spec.input)])].slice(-160),retired:true})
  return {verified:false,retired:true,reason:'fresh mismatch'}
 }
 return {answer,verified:true,source:'current exact comparison'}
}
