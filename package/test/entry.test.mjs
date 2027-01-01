import {isolated} from './contracts.mjs'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {search,suggest} from '../skills/fmp/scripts/entry.mjs'
const root=resolve('skills/fmp')
const read=file=>readFileSync(join(root,file),'utf8')

isolated(31,({call,cwd},i)=>{
 if(!i)return {
  search,catalog:()=>read('references/capabilities.md'),exists:file=>existsSync(join(root,file)),
  links:file=>Array.from(read(file).matchAll(/\]\(([^)]+)\)/g),([,link])=>existsSync(resolve(root,dirname(file),link)))
 }
 return {
  search,suggest,
  run:({command,input})=>{
   const {status,stdout,stderr}=call(command,input)
   return {status,text:stdout+stderr,files:command.startsWith('start')?null:readdirSync(cwd)}
  },
  research:text=>/research job ID.*\s+Next:.*resume.*dev status/.test(text),
  unknown:text=>/Unknown command.*fmp find/.test(text),
  repair:text=>/repair.md/.test(text)
 }
})
