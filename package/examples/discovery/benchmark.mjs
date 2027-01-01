// Frank Sharpe · MIT. Same verified task, fresh processes. Installation is excluded.
import {readFileSync} from 'node:fs'
import {session,child} from '../session.mjs'
import assert from 'node:assert/strict'
import {advise} from '../../skills/fmp/scripts/advisor.mjs'
const cli=new URL('../../skills/fmp/scripts/fmp.mjs',import.meta.url)
const get=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const first=get('labels'),second=get('extension')
await session('fmp-fresh-',root=>{
 const times={prior:[],fresh:[]}
 function run(project,task){
  const start=performance.now()
  const row=JSON.parse(child(root,cli,['discover'],6000,
   {FMP_PERSON:'probe',FMP_PROJECT:project,FMP_PROFILE:'local'},JSON.stringify(task)))
  const ms=performance.now()-start
  assert.ok(row.stored&&row.evidence.allPassed&&row.probes.every(p=>!p.failed))
  return {ms,evaluated:row.evaluated,method:row.program}
 }
 for(const [i,{seed,order}] of advise(533,'null').entries()){
  const round={seed:run(seed,first)}
  for(const mode of order){
   const r=run(mode+i,{...second,compareSearch:false,seedVersion:mode==='prior'?first.version:undefined})
   times[mode].push(r.ms)
   round[mode]=r
  }
  assert.deepEqual(round.prior.method,round.fresh.method)
  console.log(JSON.stringify(round))
 }
 console.log(JSON.stringify(advise(533,JSON.stringify(times))))
})
