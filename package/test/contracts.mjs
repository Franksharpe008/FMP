// First Motion Protocol · Frank Sharpe · MIT
// Test-only bindings. Only the named operations of each suite are available.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import test from 'node:test'
const binary=new WebAssembly.Module(readFileSync(new URL('./contracts.wasm',import.meta.url)))
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const prompt=fileURLToPath(new URL('../skills/fmp/scripts/prompt-entry.mjs',import.meta.url))
export function runCLI(args,input='',{cwd,env,promptEntry=false}={}){
 const p=spawnSync(process.execPath,[promptEntry?prompt:cli,...args],{input,cwd,env,encoding:'utf8'})
 if(p.error)throw p.error
 assert.notEqual(p.status,null)
 return {status:p.status,stdout:p.stdout,stderr:p.stderr}
}
export function caseNames(suite){
 const core=new WebAssembly.Instance(binary,{env:{fmp_call(){throw Error("inventory is read only")}}}).exports
 core.__wasm_call_ctors?.()
 const cap=16384,p=core.blood_alloc(cap,16)>>>0
 assert(p,'test inventory buffer')
 try{
   const n=core.case_list(suite,p,cap)
   assert(n>0&&n<=cap,'missing suite '+suite)
   const titles=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(new Uint8Array(core.memory.buffer,p,n)))
   assert(Array.isArray(titles)&&titles.length===core.case_count(suite),'incomplete suite '+suite)
   return titles
 }finally{core.blood_free(p,cap)}
}
export function contracts(suite,setup,commands={}){
 const titles=caseNames(suite)
 const encode=new TextEncoder(),decode=new TextDecoder('utf8',{fatal:true})
 for(const [i,title] of titles.entries())test(title,t=>{
   // An async fixture owns a short transcript per case. Resume in fresh Wasm,
   // matching each request before returning the old bytes. No host call repeats.
   const log=typeof setup==='function'?[]:null,api=log?setup(t,i):setup
   const pause=Symbol()
   let core,pending,last,calls
   const text=(p,n)=>decode.decode(new Uint8Array(core.memory.buffer,p,Number(n)))
   function record(op,request,answer,thrown=false){
     if(thrown&&!(answer instanceof Error))throw answer
     const bytes=encode.encode(JSON.stringify(thrown?answer.message:answer))
     log?.push({op,request,bytes,thrown})
     return {bytes,thrown}
   }
   function dispatch(op,request){
     const input=JSON.parse(request)
     if(Object.hasOwn(commands,op)){
       const p=runCLI(commands[op],JSON.stringify(input))
       return record(op,request,{status:p.status,empty:p.stdout==='',body:p.status===0||p.status===2&&p.stdout?JSON.parse(p.stdout):null})
     }
     assert(Object.hasOwn(api,op),'unregistered operation '+op)
     let answer
     try{answer=api[op](input)}
     catch(e){return record(op,request,e,true)}
     if(answer instanceof Promise){
       assert(log,'asynchronous operations require a fixture')
       pending=answer.then(x=>record(op,request,x),e=>record(op,request,e,true))
       throw pause
     }
     return record(op,request,answer)
   }
   function fmp_call(key,len,ptr,n,out,cap){
     const op=text(key,len),request=text(ptr,n),prior=log?.[calls]
     calls++;last=op
     if(prior){
       assert.equal(op,prior.op,'operation changed on resume')
       assert(request===prior.request,'input changed on resume at '+op)
     }
     const {bytes,thrown}=prior??dispatch(op,request)
     assert(bytes.length>0&&bytes.length<=Number(cap),'response length '+op)
     new Uint8Array(core.memory.buffer,out,bytes.length).set(bytes)
     return thrown?-bytes.length:bytes.length
   }
   function run(){
     calls=0
     core=new WebAssembly.Instance(binary,{env:{fmp_call}}).exports
     core.__wasm_call_ctors?.()
     let reason
     try{reason=core.exercise(suite,i)}
     catch(e){if(e!==pause)throw e;return pending.then(run)}
     assert.equal(reason,0,title+' failed at '+last+' after '+calls+' calls')
     assert(calls>0&&(!log||log.length===calls),'incomplete test calls')
   }
   return run()
 })
}
