import {contracts} from './contracts.mjs'
import {mkdtempSync,readFileSync,rmSync,readdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {makeIndex,catalog} from '../skills/fmp/scripts/retrieval.mjs'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
contracts(57,[
 "fresh process recovers four distinct rules from checked misses and recomputes new values",
 "profiles, models, project, environment and withdrawn shortcuts stay separate",
 "success also probes without inventing a missing correction, corrupt evidence blocks reuse",
 "low-precision shortlisting followed by exact rescoring preserves the chosen checks"
],(t,i)=>{
 if(i===3){
  const items=catalog(),db=makeIndex(items)
  return {index:()=>({items,stats:db.stats}),query:args=>db.query(...args)}
 }
 const home=mkdtempSync(join(tmpdir(),'fmp-retrieval-'))
 t.after(()=>rmSync(home,{recursive:true,force:true}))
 let file
 return {
  call:({args,input,scope})=>{
   const {status,stdout}=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',input:JSON.stringify(input)+'\n',timeout:10000,
    env:{...process.env,FMP_HOME:home,FMP_PERSON:'one',FMP_PROJECT:'p',FMP_PROFILE:'x',FMP_ENVIRONMENT:'one',...scope}})
   return {status,body:status===1?null:JSON.parse(stdout)}
  },
  find:()=>{
   const names=readdirSync(home,{recursive:true}).filter(x=>x.endsWith('.json'))
   file=names.length?join(home,names[0]):null
   return names
  },
  read:()=>readFileSync(file,'utf8'),
  replace:([from,to])=>{writeFileSync(file,readFileSync(file,'utf8').replace(from,to));return null}
 }
})
