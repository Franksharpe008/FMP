// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {runCLI} from './contracts.mjs'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {assessBatch,receiveBatch,routeBatch,agentState} from '../skills/fmp/scripts/readiness.mjs'
import {digest,readinessCode} from '../skills/fmp/scripts/engine.mjs'
import {strictRecord} from '../skills/fmp/scripts/strict-record.mjs'
contracts(8,[
 "Blood checks exact evidence and distinguishes review from failed checks",
 "dependency order is irrelevant and holds transitively block later work",
 "malformed or ambiguous evidence is refused",
 "receiver refuses stale, modified and permission-bearing receipts",
 "routing preserves correct proposals, records corrections and holds malformed proposals",
 "model snapshot is pinned to an explicit local workspace and never contains raw evidence",
 "one bad message cannot grant the next job permission or reuse the prior result",
 "duplicate proof fields fail instead of overriding a failed check"
],t=>{
 let dir,path,env
 return {
  assessBatch,receiveBatch,routeBatch,readinessCode,strictRecord,
  probe:q=>({result:routeBatch(q),label:q.proposal.label}),
  save:wire=>{
   dir=mkdtempSync(join(tmpdir(),'fmp-blood-'))
   t.after(()=>rmSync(dir,{recursive:true,force:true}))
   path=join(dir,'snapshot');writeFileSync(path,wire)
   env={FMP_WORKSPACE:dir,FMP_TEAM_INPUT:path,FMP_TEAM_DIGEST:digest(wire)}
   return null
  },
  write:wire=>writeFileSync(path,wire)??null,
  local:()=>agentState(dir,env),empty:()=>agentState(dir,{}),outside:()=>agentState(tmpdir(),env),
  stream:x=>runCLI(['team','assess','--stream'],x),cli:x=>runCLI(['team','assess'],x)
 }
})
