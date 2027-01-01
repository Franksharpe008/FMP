import {isolated,runCLI} from './contracts.mjs'
import fs from 'node:fs'
import {join} from 'node:path'
isolated(54,({cwd})=>{
 const put=(file,text)=>{fs.writeFileSync(join(cwd,file),text);return null}
 return {
  a:text=>put('a.csv',text),b:text=>put('b.csv',text),
  call:({args,input})=>{
   if(input)put('map.json',JSON.stringify(input))
   return runCLI(['onboard','a.csv','b.csv',...args],'',{cwd})
  },
  checkup:()=>runCLI(['dev','checkup'],'',{cwd,timeout:30000}),
  files:()=>fs.readdirSync(cwd)
 }
})
