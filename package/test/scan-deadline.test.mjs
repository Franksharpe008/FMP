import test from 'node:test'
import assert from 'node:assert/strict'
import {inspect} from '../skills/fmp/scripts/nav.mjs'
import {fileURLToPath} from 'node:url'
test('an explicit scan tolerates a short scheduler pause and still stops when over budget',()=>{
 const dir=fileURLToPath(new URL('../skills/fmp',import.meta.url))
 const desc=Object.getOwnPropertyDescriptor(performance,'now')
 let ms=0
 try{
  const clock=delta=>Object.defineProperty(performance,'now',{configurable:true,value:()=>{let r=ms;ms=delta;return r}})
  clock(45)
  assert.equal(inspect(dir).partial,true)
  ms=0
  assert.deepEqual(inspect(dir,{explicit:true}),inspect(dir,{explicit:true}))
  ms=0;clock(500)
  assert.equal(inspect(dir,{explicit:true}).partial,true)
 } finally{
  if(desc)Object.defineProperty(performance,'now',desc)
  else delete performance.now
 }
})
