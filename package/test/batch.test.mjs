// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseCSV,reconcile,reconcileWithAgent} from '../skills/fmp/scripts/reconcile.mjs'
import browser from '../skills/fmp/scripts/batch.cjs'
import {plan,casesFor} from '../examples/field/cases.mjs'
const sample=casesFor('sound',2)
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const fixture=file=>fileURLToPath(new URL('../examples/field/'+file+'.csv',import.meta.url))
const run=(args,input='')=>spawnSync(process.execPath,[cli,'reconcile',...args],{input,encoding:'utf8'})
function privateHome(t){
  const home=mkdtempSync(join(tmpdir(),'fmp test '))
  const last=process.env.FMP_HOME,person=process.env.FMP_PERSON
  process.env.FMP_HOME=home
  process.env.FMP_PERSON='batch'
  t.after(()=>{
    if(last===undefined)delete process.env.FMP_HOME
    else process.env.FMP_HOME=last
    if(person===undefined)delete process.env.FMP_PERSON
    else process.env.FMP_PERSON=person
    rmSync(home,{recursive:true,force:true})
  })
  return home
}
contracts(69,[
 "CLI rejects malformed UTF-8 and extra arguments without emitting a clean report",
 "installed checkup uses fresh processes without writing to the user store"
],t=>{
 const home=privateHome(t)
 const result=({status,stdout})=>({status,stdout})
 return {
  csv:bytes=>{
   const file=join(home,'bad.csv')
   writeFileSync(file,Buffer.from(bytes))
   return result(run([fixture('expected'),file]))
  },
  stdin:x=>result(run([],Array.isArray(x)?Buffer.from(x):x)),
  sample:()=>sample.batch,
  check:()=>result(spawnSync(process.execPath,[cli,'checkup'],{encoding:'utf8'})),
  files:()=>readdirSync(home)
 }
})

contracts(24,[
 "CLI keeps count ties and exceptions visible and accepts corrected, reordered data",
 "declared cases agree with two implementations and the labels",
 "IDs are case sensitive, preserve zeroes and can be object keys",
 "stale beats a wrong value, and ambiguous duplicates are never auto-selected",
 "quoted CSV preserves escapes, literal spaces, commas and embedded line endings",
 "ambiguous and malformed records fail closed",
 "failed agent check changes the first method for matching work only",
 "a malformed or duplicate model result is rejected and clean work can stay clean"
],(t,id)=>{
 const home=id>=6?privateHome(t):null
 return {
  sample:()=>sample,plan:()=>plan,cases:a=>casesFor(...a),reconcile,
  browser:x=>browser.reconcile(x),conflict:x=>browser.reconcile(x,()=>[false]),
  parse:a=>parseCSV(...a),huge:n=>parseCSV('a'.repeat(n),'returned'),
  surrogate:x=>{x.expected[0].value='\ud800';return reconcile(x)},
  cli:files=>{const {status,stdout}=run(files.map(fixture));return {status,stdout}},
  agent:([batch,opts,output,cancel])=>reconcileWithAgent(batch,{...opts,ask:async()=>output,...cancel&&{signal:AbortSignal.abort()}}),
  person:name=>process.env.FMP_PERSON=name,
  saved:()=>readdirSync(home,{recursive:true}).filter(x=>x.endsWith('.json')).map(n=>readFileSync(join(home,n),'utf8'))
 }
})
