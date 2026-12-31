// First Move Protocol · Frank Sharpe · MIT
// Bounded synthesis from examples. The interpreter never evaluates generated code.
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {assess,digest,profile,stableJSON} from './engine.mjs'
import {memoryDirectory,readPrivate,resume} from './continuity.mjs'
const need=(x,msg)=>{if(!x)throw Error(msg)}
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
const hash=x=>digest(stableJSON(x))
import makeMethods from './methods.cjs'
const {values,labels,valid,vocabulary,transform,search,probe,properties,ambiguity}=makeMethods(hash)
export {vocabulary,transform}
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
 const banned=new Set(guards.flatMap(g=>({order:['sort','reverse'],case:['lower','upper'],duplicates:['unique']})[g]||[]))
 const scope=hash(['synthesis-v1',project,model,family,version,person?.revision??null,work?.data?.goal??null,work?.data?.constraints??null,guards])
 const dir=memoryDirectory(),file=path.join(dir,'learned-'+scope+'.json')
 const prior=readPrivate(file)
 if(prior){
  const {checksum,...contents}=prior
  need(hash(contents)===checksum&&prior.scope===scope&&typeof prior.revision==='string'&&
   Number.isFinite(prior.time)&&Array.isArray(prior.seen)&&prior.seen.length<=160,'Invalid stored method')
  valid(prior.program)
  need(!prior.program.some(k=>banned.has(k)),'Personal constraint conflict')
 }
 const active=recent(prior)&&originStillValid(dir,prior)?prior:null
 return {file,scope,model,prior,active,banned,closed:['satisfied','waiting'].includes(work?.data?.state)}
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
 need(checks.length,'Choose one or more declared properties')
 const results=probe(ctx.active.program,checks)
 const failed=results.some(x=>x.failed)
 return {results,passed:!failed,action:failed?'review the proposed constraints':'no failure in synthetic probes'}
}
function evaluate(program,baseline,train,fresh){
 const outcome=rows=>rows.map(({input,expected})=>{
   const before=transform(input,baseline),after=transform(input,program)
   return {input,expected,before,after}
 })
 const check=outcome(train),held=outcome(fresh)
 const vote=assess({id:'local-synthesis',profile:'local',tags:['typed','transform'],lesson:'Validate a bounded sequence against exact examples.',
  cases:check.map(({input,expected,before,after},i)=>({id:'trial-'+i,input,expected,runs:[{before,after}]})),
  fresh:{id:'reserved',input:held[0].input,expected:held[0].expected,runs:[{before:held[0].before,after:held[0].after}]}})
 const beforePassed=check.filter(r=>same(r.before,r.expected)).length
 const accepted=check.every(r=>same(r.after,r.expected))&&held.every(r=>same(r.after,r.expected))
 return {blood:vote.decision,allPassed:accepted,training:check.length,beforePassed,
   heldOut:held.length,passed:held.filter(r=>same(r.after,r.expected)).length,
   improved:accepted&&(vote.eligible||beforePassed===check.length&&program.length<baseline.length)}
}
export function discover(root,spec){
 const t=performance.now(),deadline=t+1200
 const ctx=context(root,spec)
 need(!ctx.closed,'Project paused for a decision or already satisfied')
 const {examples,holdout,fromProfile}=spec
 labels(examples,3);labels(holdout,2)
 const seen=[...examples,...holdout].map(row=>hash(row.input))
 need(new Set(seen).size===seen.length,'Training and reserved inputs must be distinct')
 const prior=ctx.active
 const labelsByInput=Object.fromEntries([...examples,...holdout].map(r=>[hash(r.input),hash(r.expected)]))
 if(prior&&Object.entries(prior.labelsByInput).some(([k,v])=>labelsByInput[k]&&labelsByInput[k]!==v))
   throw Error('A verified expected answer changed. Use a new version.')
 const baseline=valid(prior?.program??spec.baseline??[])
 if(spec.seedVersion!==undefined){
  profile(spec.seedVersion)
  need(spec.seedVersion!==spec.version&&!fromProfile,'Use a different seed revision and do not combine with transfer')
 }
 let source=null,found
 if(fromProfile!==undefined){
  need(typeof fromProfile==='string'&&fromProfile&&fromProfile!==ctx.model,'Use a distinct named source profile')
  source=context(root,spec,fromProfile).active
  need(source&&!source.imported,'No active original method in the source profile')
  need(!seen.some(h=>source.seen.includes(h)),'Transfer needs independent cases')
  need(!source.program.some(k=>ctx.banned.has(k)),'Method conflicts with the current constraints')
  found={program:source.program,evaluated:0}
 }else{
  const seed=spec.seedVersion?context(root,{...spec,version:spec.seedVersion}).active:null
  found=search(examples,ctx.banned,seed?.program,deadline)
  if(seed&&spec.compareSearch===true){
   const cold=search(examples,ctx.banned,null,deadline)
   const warm=found
   if(cold.program&&(!warm.program||cold.program.length<warm.program.length||cold.program.length===warm.program.length&&cold.evaluated<=warm.evaluated))found=cold
   found={...found,search:{withPrior:warm.evaluated,fromScratch:cold.evaluated,retained:found===warm?'prior search':'fresh search'}}
  }
 }
 const checks=properties(spec.checks??source?.checks??prior?.checks??[])
 for(const guard of [...(source?.checks??[]),...(prior?.checks??[])])need(checks.includes(guard),'Cannot discard a verified constraint')
 const result={...found,stored:false,imported:!!source}
 if(!found.program)return result
 const evidence=evaluate(found.program,baseline,examples,holdout)
 const probes=probe(found.program,checks)
 Object.assign(result,{evidence,probes,elapsedMs:performance.now()-t})
 if(probes.some(p=>p.failed))return {...result,reason:'declared property failed'}
 if(!evidence.allPassed)return {...result,reason:'reserved or training failure'}
 result.openQuestion=ambiguity(found.program,ctx.banned,[...examples,...holdout],checks)
 if(!evidence.improved)return {...result,reason:'no demonstrated improvement'}
 if(!prior&&ctx.prior?.imported&&ctx.prior.seen.some(h=>holdout.some(r=>hash(r.input)===h)))return {...result,reason:'new reserved examples required to recheck an import'}
 if(ctx.prior?.retired&&ctx.prior.seen.some(h=>holdout.some(r=>hash(r.input)===h)))return {...result,reason:'new reserved examples required after retirement'}
 if(prior&&prior.seen.some(h=>holdout.some(r=>hash(r.input)===h)))return {...result,reason:'reserved examples already used'}
 if(prior&&!Object.keys(prior.labelsByInput).every(h=>seen.includes(h)))return {...result,reason:'replay all prior controls before replacement'}
 const current=context(root,spec)
 need(!current.closed&&current.scope===ctx.scope,'Scope changed during evaluation')
 const history=[...new Set([...(source?.seen??[]),...seen])]
 need(history.length<=160,'Evidence limit reached')
 const origin=source?{origin:{scope:source.scope,revision:source.revision}}:{}
 save(ctx,{program:found.program,seen:history,imported:!!source,...origin,checks,labelsByInput})
 return {...result,stored:true,elapsedMs:performance.now()-t,reason:'verified on supplied examples'}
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
