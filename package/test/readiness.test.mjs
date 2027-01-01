// First Motion Protocol · Frank Sharpe · MIT
import {isolated,runCLI} from './contracts.mjs'
import {writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {assessBatch,receiveBatch,routeBatch,agentState} from '../skills/fmp/scripts/readiness.mjs'
import {digest,readinessCode} from '../skills/fmp/scripts/engine.mjs'
import {strictRecord} from '../skills/fmp/scripts/strict-record.mjs'
isolated(8,({cwd:dir})=>{
 let path,env
 return {
  assessBatch,receiveBatch,routeBatch,readinessCode,strictRecord,
  probe:q=>({result:routeBatch(q),label:q.proposal.label}),
  save:wire=>{
   path=join(dir,'snapshot');writeFileSync(path,wire)
   env={FMP_WORKSPACE:dir,FMP_TEAM_INPUT:path,FMP_TEAM_DIGEST:digest(wire)}
   return null
  },
  write:wire=>writeFileSync(path,wire)??null,
  local:()=>agentState(dir,env),empty:()=>agentState(dir,{}),outside:()=>agentState(tmpdir(),env),
  stream:x=>runCLI(['team','assess','--stream'],x),cli:x=>runCLI(['team','assess'],x)
 }
})
