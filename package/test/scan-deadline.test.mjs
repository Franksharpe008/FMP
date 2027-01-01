// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {inspect} from '../skills/fmp/scripts/nav.mjs'
import {fileURLToPath} from 'node:url'
contracts(71,[
 "an explicit scan tolerates a short scheduler pause and still stops when over budget"
],t=>{
 const dir=fileURLToPath(new URL('../skills/fmp',import.meta.url))
 const desc=Object.getOwnPropertyDescriptor(performance,'now')
 let ms=0
 t.after(()=>{
  if(desc)Object.defineProperty(performance,'now',desc)
  else delete performance.now
 })
 return {
  clock:delta=>{
   ms=0
   Object.defineProperty(performance,'now',{configurable:true,value:()=>{const r=ms;ms=delta;return r}})
   return null
  },
  reset:()=>ms=0,
  scan:explicit=>explicit?inspect(dir,{explicit:true}):inspect(dir)
 }
})
