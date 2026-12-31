// First Move Protocol · Frank Sharpe · MIT
// The caller supplies a trusted current state. No data field is executable.
import {strictRecord} from './strict-record.mjs'
import {readinessCode,stableJSON,digest} from './engine.mjs'
import {isDeepStrictEqual} from 'node:util'
import {readFileSync,realpathSync,lstatSync} from 'node:fs'
import {isAbsolute} from 'node:path'
const need=(v,msg)=>{if(!v)throw Error(msg)}
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype
const shape=(x,keys)=>need(record(x)&&Object.keys(x).sort().join(' ')===keys&&Object.keys(x).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(x,k)),'Invalid readiness fields')
const name=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(x)
const names=(x,min=0)=>need(Array.isArray(x)&&x.length>=min&&x.length<=64&&Array.from(x).every(name)&&new Set(x).size===x.length,'Invalid or repeated identifier')
const uint=x=>Number.isInteger(x)&&x>=0&&x<=2147483647
const reasons=['no-proof','version','run','artifact','expired','reviewer','checks','dependency','human','complete']
export function assessBatch(x){
 shape(x,'batch items now protocol revision')
 need(x.protocol==='fmp/readiness/1'&&name(x.batch)&&uint(x.revision)&&uint(x.now)&&Array.isArray(x.items)&&x.items.length>0&&x.items.length<=512,'Invalid review batch')
 const source=new Map(),answers=new Map(),active=new Set(),codes=new Map()
 function code(token){
  need(typeof token==='string'&&token.length<=256&&token.trim()===token&&token.length>0&&!/[\u0000-\u001f\u007f]/u.test(token),'Expected an exact non-empty identifier')
  if(!codes.has(token))codes.set(token,codes.size+1)
  return codes.get(token)
 }
 for(const row of x.items){
  shape(row,'human id needs proof tests work')
  need(name(row.id)&&!source.has(row.id)&&typeof row.human==='boolean','Invalid or repeated job')
  names(row.needs);names(row.tests,1)
  shape(row.work,'artifact run version')
  for(const v of Object.values(row.work))code(v)
  if(row.proof!==null){
   const p=row.proof
   shape(p,'artifact author by checks expires run version')
   need(record(p.checks)&&uint(p.expires)&&Object.keys(p.checks).length<=64&&Object.entries(p.checks).every(([k,v])=>row.tests.includes(k)&&typeof v==='boolean'),'Invalid completion evidence')
   for(const v of [p.run,p.version,p.artifact,p.author,p.by]) code(v)
  }
  source.set(row.id,row)
 }
 function visit(id){
  if(answers.has(id))return answers.get(id)
  need(!active.has(id)&&source.has(id),'Cyclic or unknown dependency')
  active.add(id)
  const {work:w,proof:p,needs,tests,human}=source.get(id)
  const parents=needs.map(visit)
  const facts=p?[1,code(w.version),code(p.version),code(w.run),code(p.run),code(w.artifact),code(p.artifact),
   x.now,p.expires,code(p.author),code(p.by),+tests.every(k=>Object.hasOwn(p.checks,k)&&p.checks[k]===true),
   +parents.every(a=>a.state==='ready'),+human]:Array(14).fill(0)
  const n=readinessCode(facts)
  const answer={id,state:n===9?'ready':n===8?'review':'recheck',reason:reasons[n]}
  active.delete(id);answers.set(id,answer)
  return answer
 }
 const results=x.items.map(r=>visit(r.id))
 return {protocol:'fmp/readiness-result/1',batch:x.batch,revision:x.revision,input:digest(stableJSON(x)),results,permission:false}
}
export function receiveBatch(x){
 shape(x,'current receipt')
 const expected=assessBatch(x.current)
 need(isDeepStrictEqual(x.receipt,expected),'Outdated or mismatched readiness receipt')
 return expected
}
export function agentState(dir,env=process.env){
 // Opt-in snapshot only. Compact classifications are the only fields visible to the model.
 if(!env.FMP_TEAM_INPUT)return ''
 try{
  const path=env.FMP_TEAM_INPUT,allowed=env.FMP_WORKSPACE
  need([dir,path,allowed].every(p=>p&&isAbsolute(p))&&realpathSync(dir)===realpathSync(allowed),'Wrong workspace')
  const stat=lstatSync(path)
  need(stat.isFile()&&stat.size<=1048576&&stat.size>0,'Invalid snapshot')
  const raw=readFileSync(path)
  need(digest(raw)===env.FMP_TEAM_DIGEST,'Snapshot changed')
  const output=assessBatch(strictRecord(new TextDecoder('utf-8',{fatal:true}).decode(raw)))
  need(output.results.length<=32,'Request a smaller model context')
  return 'FMP checked state '+output.batch+' revision '+output.revision+'. '+output.results.map(r=>r.id+'='+r.state).join(', ')+'. Match state names to the current destination policy. Never infer action permission.'
 }catch{return 'FMP checked state unavailable. Hold for a fresh local check.'}
}

// Never trust a route supplied by the proposing model. Use only a receiver's policy.
// Return a decision record without sending work or changing the underlying state.
export function routeBatch(x){
 shape(x,'current destinations proposal receipt')
 const {current,receipt,proposal,destinations}=x
 const result=receiveBatch({current,receipt})
 shape(destinations,'ready recheck review')
 const labels=Object.values(destinations)
 need(labels.every(name)&&new Set(labels.map(k=>k.toLowerCase())).size===3,'Use three distinct receiving labels')
 if(proposal!==null){
  need(record(proposal)&&Object.keys(proposal).length===result.results.length&&result.results.every(({id})=>Object.hasOwn(proposal,id)&&labels.includes(proposal[id])),'Unusable proposal. Hold or explicitly request direct routing.')
 }
 const routes=result.results.map(({id,state,reason})=>{
  const destination=destinations[state]
  const proposed=proposal===null?null:proposal[id]
  return {id,state,reason,proposed,destination,source:proposed===null?'direct':destination===proposed?'confirmed':'corrected'}
 })
 return {protocol:'fmp/routes/1',input:result.input,batch:result.batch,revision:result.revision,policy:digest(stableJSON(destinations)),routes,permission:false}
}
