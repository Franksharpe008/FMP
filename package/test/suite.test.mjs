// FMP · Frank Sharpe · MIT
import {isolated,caseNames,example as sample,packagePath} from './contracts.mjs'
import test from 'node:test'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {readFileSync,writeFileSync,cpSync} from 'node:fs'
import {adapt} from '../skills/fmp/scripts/adapt.mjs'
import {cycle} from '../skills/fmp/scripts/cycle.mjs'
const job=sample('adapt/lookup'),example=sample('resolve/cycle')
function observe(call,args,input,profile='one'){
 return call(args,JSON.stringify(input),{FMP_PROFILE:profile,FMP_HOST:profile})
}

isolated(32,({call})=>{
 return {
  adapt,cycle,job:()=>job,example:()=>example,
  concepts:()=>sample('originality'),
  rounds:()=>[1,2,3].map(n=>sample('rounds/'+n)),
  current:x=>observe(call,['cycle'],x),save:x=>observe(call,['cycle','--save'],x),
  pending:profile=>observe(call,['pending'],undefined,profile)
 }
})

// These companion checks are conditional on a working Python executable.
const python=spawnSync(process.env.FMP_PYTHON||'python3',['-V']).status===0
if(!python)for(const title of caseNames(68))test.skip(title,()=>{})
else isolated(68,({call,cwd:d},i)=>{
 if(i===1)cpSync(packagePath('skills/fmp/companions/scratch-that/assets/two-customers'),d,{recursive:true})
 return {
  roll:([name,...args])=>observe(call,['roll-call','check',packagePath('examples/field/expected.csv'),packagePath('examples/field/'+name+'.csv'),...args]),
  scratch:()=>observe(call,['scratch-that','plan.json','--json']),
  edit:([n,from,to])=>{
   const file=join(d,['summary.txt','order.csv'][n])
   return writeFileSync(file,readFileSync(file,'utf8').replace(from,to))??null
  }
 }
})
