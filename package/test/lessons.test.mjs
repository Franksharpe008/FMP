import {isolated,runCLI} from './contracts.mjs'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {makeIndex,catalog} from '../skills/fmp/scripts/retrieval.mjs'
isolated(57,({home,env,timeout},i)=>{
 if(i===3){
  const items=catalog(),db=makeIndex(items)
  return {index:()=>({items,stats:db.stats}),query:args=>db.query(...args)}
 }
 let file
 return {
  call:({args,input,scope})=>runCLI(args,JSON.stringify(input)+'\n',{timeout,env:{...env,...scope}}),
  find:()=>{
   const names=readdirSync(home,{recursive:true}).filter(x=>x.endsWith('.json'))
   file=names.length?join(home,names[0]):null
   return names
  },
  read:()=>readFileSync(file,'utf8'),
  replace:([from,to])=>{writeFileSync(file,readFileSync(file,'utf8').replace(from,to));return null}
 }
})
