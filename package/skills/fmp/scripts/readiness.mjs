// First Motion Protocol · Frank Sharpe · MIT
// The caller supplies a trusted current state. No data field is executable.
import {strictRecord} from './strict-record.mjs'
import {advise} from './advisor.mjs'
import {stableJSON,digest} from './engine.mjs'
import {isDeepStrictEqual} from 'node:util'
import {readFileSync,realpathSync,lstatSync} from 'node:fs'
import {isAbsolute} from 'node:path'
const need=(v,msg)=>{if(!v)throw Error(msg)}
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype
const shape=(x,keys)=>need(record(x)&&Object.keys(x).sort().join(' ')===keys&&Object.keys(x).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(x,k)),'Invalid readiness fields')
export function assessBatch(x){
 shape(x,'batch items now protocol revision')
 need(Array.isArray(x.items)&&x.items.length>=1&&x.items.length<=512,'Invalid review batch')
 // The wire distinguishes a missing property from an explicit null proof.
 // Do not let serialization normalize an absent field into a verdict.
 for(const row of x.items){
   shape(row,'human id needs proof tests work')
   shape(row.work,'artifact run version')
   if(row.proof!==null){
     shape(row.proof,'artifact author by checks expires run version')
     need(record(row.proof.checks),'Invalid completion evidence')
   }
 }
 const wire=stableJSON(x)
 const results=advise(7,wire,131072)
 return {protocol:'fmp/readiness-result/1',batch:x.batch,revision:x.revision,input:digest(wire),results,permission:false}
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
 need(proposal===null||record(proposal),'Unusable routing proposal')
 const routes=advise(8,stableJSON({current,destinations,proposal}),262144)
 return {protocol:'fmp/routes/1',input:result.input,batch:result.batch,revision:result.revision,policy:digest(stableJSON(destinations)),routes,permission:false}
}
