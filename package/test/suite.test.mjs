// FMP · Frank Sharpe · MIT
import test from 'node:test'
import {contracts,caseNames} from './contracts.mjs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,rmSync,cpSync} from 'node:fs'
import {adapt} from '../skills/fmp/scripts/adapt.mjs'
import {cycle} from '../skills/fmp/scripts/cycle.mjs'
const root=fileURLToPath(new URL('../',import.meta.url)),cli=join(root,'skills/fmp/scripts/fmp.mjs')
const read=x=>JSON.parse(readFileSync(join(root,x),'utf8'))
const job=read('examples/adapt/lookup.json'),example=read('examples/resolve/cycle.json')
function temp(t){
 const dir=mkdtempSync(join(tmpdir(),'FMP local check '))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 return dir
}
function observe(dir,args,input,profile='one'){
 const p=spawnSync(process.execPath,[cli,...args],{cwd:dir,env:{...process.env,FMP_HOME:join(dir,'memory'),FMP_HOST:profile,FMP_PERSON:'test',FMP_PROJECT:'test',FMP_PROFILE:profile},input:JSON.stringify(input),encoding:'utf8',timeout:12000})
 return {status:p.status,body:p.stdout?JSON.parse(p.stdout):null,stderr:p.stderr}
}

contracts(32,(t,i)=>{
 const dir=i>=5&&i<=7?temp(t):null
 return {
  adapt,cycle,job:()=>job,example:()=>example,
  concepts:()=>read('examples/originality.json'),
  rounds:()=>[1,2,3].map(n=>read('examples/rounds/'+n+'.json')),
  current:x=>observe(dir,['cycle'],x),save:x=>observe(dir,['cycle','--save'],x),
  pending:profile=>observe(dir,['pending'],undefined,profile)
 }
})

// These companion checks are conditional on a working Python executable.
const python=spawnSync(process.env.FMP_PYTHON||'python3',['-V']).status===0
if(!python)for(const title of caseNames(68))test.skip(title,()=>{})
else contracts(68,(t,i)=>{
 const d=temp(t)
 if(i===1)cpSync(join(root,'skills/fmp/companions/scratch-that/assets/two-customers'),d,{recursive:true})
 return {
  roll:([name,...args])=>observe(d,['roll-call','check',join(root,'examples/field/expected.csv'),join(root,'examples/field/'+name+'.csv'),...args]),
  scratch:()=>observe(d,['scratch-that','plan.json','--json']),
  edit:([n,from,to])=>{
   const file=join(d,['summary.txt','order.csv'][n])
   return writeFileSync(file,readFileSync(file,'utf8').replace(from,to))??null
  }
 }
})
