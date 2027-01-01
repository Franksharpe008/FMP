// First Move Protocol · Frank Sharpe · MIT
// Bounded synthesis from examples. The interpreter never evaluates generated code.
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {memoryPolicy as policy} from './memory-port.mjs'
import {assess,digest,profile,stableJSON} from './engine.mjs'
import {memoryDirectory,readPrivate,resume} from './continuity.mjs'
const need=(x,msg)=>{if(!x)throw Error(msg)}
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
const hash=x=>digest(stableJSON(x))
import makeMethods from './methods.cjs'
const {values,labels,vocabulary,transform,search,probe,properties,ambiguity}=makeMethods(hash)
export {vocabulary,transform}
const intact=({checksum,...body})=>checksum===hash(body)
// One direct link only. Never follow a filepath or a chain from a saved record.
function originStillValid(dir,method){
 if(!method.imported)return true
 const link=method.origin
 if(!link||typeof link.scope!=='string'||!/^[0-9a-f]{64}$/.test(link.scope)||typeof link.revision!=='string')return false
 const row=readPrivate(path.join(dir,'learned-'+link.scope+'.json'))
 const source={revision:link.revision,program:method.program}
 return row&&policy(131,{scope:link.scope,source,row,now:Date.now()}).fresh&&intact(row)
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
 const {fresh,banned,closed}=policy(131,{scope,row:prior||null,checked:!!prior&&intact(prior),
  now:Date.now(),guards,state:work?.data?.state,vocabulary})
 const active=fresh&&originStillValid(dir,prior)?prior:null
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
 const options={fromProfile,seedVersion:spec.seedVersion,baseline:prior?undefined:spec.baseline}
 const {seen,labelsByInput,baseline,transfer,seed}=policy(133,{start:{training:{rows,prior},options,version:spec.version,model:ctx.model,vocabulary}})
 const source=transfer?context(root,spec,fromProfile).active:null
 const history=policy(63,{transfer,source,seen,banned:[...ctx.banned]})
 let found
 if(source)found={program:source.program,evaluated:0}
 else{
  const earlier=seed?context(root,{...spec,version:spec.seedVersion}).active:null
  found=search(examples,ctx.banned,earlier?.program,deadline)
  if(earlier&&spec.compareSearch===true)found=policy(64,{warm:found,cold:search(examples,ctx.banned,null,deadline)})
 }
 const checks=policy(66,{checks:properties(spec.checks??source?.checks??prior?.checks??[]),
  required:[...(source?.checks??[]),...(prior?.checks??[])]})
 const result={...found,stored:false,imported:!!source}
 if(!found.program)return result
 const trial=evaluate(found.program,baseline,examples,holdout)
 const probes=probe(found.program,checks)
 const comparison={...trial,probes,seen,previous:ctx.prior,active:!!prior,history:history.length}
 const {evidence,inspect,record,reason}=policy(133,{finish:{comparison,program:found.program,history,source,checks,labelsByInput}})
 Object.assign(result,{evidence,probes,elapsedMs:performance.now()-t})
 if(inspect)result.openQuestion=ambiguity(found.program,ctx.banned,all,checks)
 if(!record)return {...result,reason}
 const current=context(root,spec)
 need(!current.closed&&current.scope===ctx.scope,'Scope changed during evaluation')
 save(ctx,record)
 return {...result,stored:true,elapsedMs:performance.now()-t,reason}
}
export function useMethod(root,spec){
 const ctx=context(root,spec)
 need(ctx.active&&!ctx.closed,'No active method for this context')
 const answer=transform(spec.input,ctx.active.program)
 const checked=Object.hasOwn(spec,'expected'),matched=checked&&same(answer,values(spec.expected,4096))
 const mismatch=checked&&!matched
 const {result,retire}=policy(132,{checked,matched,seen:mismatch?ctx.active.seen:[],input:mismatch?hash(spec.input):''})
 if(retire){save(ctx,retire);return result}
 return {answer,...result}
}
