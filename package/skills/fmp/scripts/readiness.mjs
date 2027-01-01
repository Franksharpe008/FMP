// First Motion Protocol · Frank Sharpe · MIT
// The caller supplies a trusted current state. No data field is executable.
import {strictRecord} from './strict-record.mjs'
import {advise,need} from './advisor.mjs'
import {dict} from './memory-port.mjs'
import {stableJSON,digest} from './engine.mjs'
import {isDeepStrictEqual} from 'node:util'
import {readFileSync,realpathSync,lstatSync} from 'node:fs'
import {isAbsolute} from 'node:path'
const record=x=>dict(x)&&Object.getPrototypeOf(x)===Object.prototype
const fields=valid=>need(valid,'Invalid readiness fields')
// The host rejects exotic objects before JSON serialization can mask them.
// Blood owns the schema, snapshot digest, receipt check and routing decision.
function snapshot(x){
 fields(record(x))
 if(!Array.isArray(x.items)||!x.items.length||x.items.length>512)return
 for(const row of x.items){
  fields(record(row)&&record(row.work)&&Object.hasOwn(row,'proof'))
  if(row.proof!==null){
   fields(record(row.proof)&&Object.hasOwn(row.proof,'checks'))
   need(record(row.proof.checks),'Invalid completion evidence')
  }
 }
}
function run(action,x){
 if(action===480)snapshot(x)
 else{
  fields(record(x))
  snapshot(x.current)
  if(action===482){
   fields(record(x.destinations)&&Object.hasOwn(x,'proposal'))
   need(x.proposal===null||record(x.proposal),'Unusable routing proposal')
  }
 }
 const wire=stableJSON(x)
 if(action!==480)need(isDeepStrictEqual(x.receipt,JSON.parse(wire).receipt),'Outdated or mismatched readiness receipt')
 const result=advise(action,wire,262144)
 need(!result.error,result.error)
 return result
}
export const assessBatch=x=>run(480,x)
export const receiveBatch=x=>run(481,x)
export const routeBatch=x=>run(482,x)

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
  const x=strictRecord(new TextDecoder('utf-8',{fatal:true}).decode(raw))
  snapshot(x)
  return advise(76,stableJSON(x))
 }catch{return 'FMP checked state unavailable. Hold for a fresh local check.'}
}
