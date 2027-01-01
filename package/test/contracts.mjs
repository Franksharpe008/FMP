// First Motion Protocol · Frank Sharpe · MIT
// An independent test-only module. Expose only the named operations for this suite.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import test from 'node:test'
const binary=new WebAssembly.Module(readFileSync(new URL('./contracts.wasm',import.meta.url)))
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
export function contracts(suite,titles,api,commands={}){
 assert(titles.length>0)
 const inventory=new WebAssembly.Instance(binary,{env:{fmp_call(){throw Error("inventory is read only")}}}).exports
 inventory.__wasm_call_ctors?.()
 assert.equal(inventory.case_count(suite),titles.length,"incomplete suite")
 const encode=new TextEncoder(),decode=new TextDecoder('utf8',{fatal:true})
 for(const [i,title] of titles.entries())test(title,()=>{
   let last='',calls=0
   const text=(p,n)=>decode.decode(new Uint8Array(core.memory.buffer,p,Number(n)))
   function fmp_call(key,len,ptr,n,out,cap){
     const op=text(key,len),input=JSON.parse(text(ptr,n))
     calls++;last=op
     let answer,thrown=false
     if(Object.hasOwn(commands,op)){
       const p=spawnSync(process.execPath,[cli,...commands[op]],{input:JSON.stringify(input),encoding:'utf8'})
       if(p.error)throw p.error
       assert.notEqual(p.status,null)
       answer={status:p.status,empty:p.stdout==='',body:p.status===0||p.status===2&&p.stdout?JSON.parse(p.stdout):null}
     }else{
       assert(Object.hasOwn(api,op),'unregistered operation '+op)
       try{answer=api[op](input)}
       catch(e){if(!(e instanceof Error))throw e;answer=e.message;thrown=true}
     }
     const bytes=encode.encode(JSON.stringify(answer))
     assert(bytes.length>0&&bytes.length<=Number(cap),'response length '+op)
     new Uint8Array(core.memory.buffer,out,bytes.length).set(bytes)
     return thrown?-bytes.length:bytes.length
   }
   const core=new WebAssembly.Instance(binary,{env:{fmp_call}}).exports
   core.__wasm_call_ctors?.()
   const reason=core.exercise(suite,i)
   assert.equal(reason,0,'test contract failed at '+last+' after '+calls+' calls')
   assert(calls>0)
 })
}
