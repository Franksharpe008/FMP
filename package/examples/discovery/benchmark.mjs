// Frank Sharpe · MIT. Same verified task, fresh processes. Installation is excluded.
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const cli=fileURLToPath(new URL('../../skills/fmp/scripts/fmp.mjs',import.meta.url))
const get=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const first=get('labels'),second=get('extension')
const root=mkdtempSync(join(tmpdir(),'fmp-fresh-'))
const times={prior:[],fresh:[]}
function run(project,task){
 const start=performance.now()
 const row=JSON.parse(execFileSync(process.execPath,[cli,'discover'],{cwd:root,timeout:6000,input:JSON.stringify(task),encoding:'utf8',
  env:{...process.env,FMP_HOME:root,FMP_PERSON:'probe',FMP_PROJECT:project,FMP_PROFILE:'local'}}))
 const ms=performance.now()-start
 assert.ok(row.stored&&row.evidence.allPassed&&row.probes.every(p=>!p.failed))
 return {ms,evaluated:row.evaluated,method:row.program}
}
try{
 for(let i=0;i<8;i++){
  const round={seed:run('prior'+i,first)}
  for(const mode of (i%2?['prior','fresh']:['fresh','prior'])){
   const r=run(mode+i,{...second,compareSearch:false,seedVersion:mode==='prior'?first.version:undefined})
   times[mode].push(r.ms)
   round[mode]=r
  }
  assert.deepEqual(round.prior.method,round.fresh.method)
  console.log(JSON.stringify(round))
 }
 const sum=v=>v.reduce((s,n)=>s+n,0)
 console.log(JSON.stringify({rounds:8,ratio:sum(times.fresh)/sum(times.prior),freshMs:sum(times.fresh),priorMs:sum(times.prior)}))
}finally{rmSync(root,{recursive:true,force:true})}
