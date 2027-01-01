// First Motion Protocol · Frank Sharpe · MIT
import {isolated,runCLI} from './contracts.mjs'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseCSV,reconcile,reconcileWithAgent} from '../skills/fmp/scripts/reconcile.mjs'
import browser from '../skills/fmp/scripts/batch.cjs'
import {plan,casesFor} from '../examples/field/cases.mjs'
const sample=casesFor('sound',2)
const fixture=file=>fileURLToPath(new URL('../examples/field/'+file+'.csv',import.meta.url))
const run=(args,input)=>runCLI(['reconcile',...args],input)
isolated(69,({home})=>{
 return {
  csv:bytes=>{
   const file=join(home,'bad.csv')
   writeFileSync(file,Buffer.from(bytes))
   return run([fixture('expected'),file])
  },
  stdin:x=>run([],Array.isArray(x)?Buffer.from(x):x),
  sample:()=>sample.batch,
  check:()=>runCLI(['checkup']),
  files:()=>readdirSync(home)
 }
})

isolated(24,({home})=>{
 return {
  sample:()=>sample,plan:()=>plan,cases:a=>casesFor(...a),reconcile,
  browser:x=>browser.reconcile(x),conflict:x=>browser.reconcile(x,()=>[false]),
  parse:a=>parseCSV(...a),huge:n=>parseCSV('a'.repeat(n),'returned'),
  surrogate:x=>{x.expected[0].value='\ud800';return reconcile(x)},
  cli:files=>run(files.map(fixture)),
  agent:([batch,opts,output,cancel])=>reconcileWithAgent(batch,{...opts,ask:async()=>output,...cancel&&{signal:AbortSignal.abort()}}),
  person:name=>process.env.FMP_PERSON=name,
  saved:()=>readdirSync(home,{recursive:true}).filter(x=>x.endsWith('.json')).map(n=>readFileSync(join(home,n),'utf8'))
 }
})
