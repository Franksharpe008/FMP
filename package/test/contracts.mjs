// First Motion Protocol · Frank Sharpe · MIT
// Test-only bindings. Only the named operations of each suite are available.
import {readFileSync,mkdtempSync,realpathSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import test from 'node:test'
const binary=new WebAssembly.Module(readFileSync(new URL('./contracts.wasm',import.meta.url)))
export const packagePath=name=>fileURLToPath(new URL('../'+name,import.meta.url))
export const readJSON=file=>JSON.parse(readFileSync(file,'utf8'))
export const example=name=>readJSON(packagePath('examples/'+name+'.json'))
export const skill=()=>readFileSync(packagePath('skills/fmp/SKILL.md'),'utf8')
export const cli=packagePath('skills/fmp/scripts/fmp.mjs')
const prompt=packagePath('skills/fmp/scripts/prompt-entry.mjs')
export function runCLI(args,input='',{cwd,env,promptEntry=false,timeout}={}){
 const p=spawnSync(process.execPath,[promptEntry?prompt:cli,...args],{input,cwd,env,timeout,encoding:'utf8'})
 if(p.error)throw p.error
 assert.notEqual(p.status,null)
 return {status:p.status,stdout:p.stdout,stderr:p.stderr}
}
export function checked({status,stdout,stderr},fail=false,raw=false){
 if(fail){assert.notEqual(status,0);return stderr}
 assert.equal(status,0,stderr)
 return raw?stdout:JSON.parse(stdout)
}
function inventory(suite,id){
 const core=new WebAssembly.Instance(binary,{env:{fmp_call(){throw Error("inventory is read only")}}}).exports
 core.__wasm_call_ctors?.()
 const cap=16384,p=core.blood_alloc(cap,16)>>>0
 assert(p,'test inventory buffer')
 try{
   let n
   if(typeof id==='string'){
     const bytes=new TextEncoder().encode(id)
     new Uint8Array(core.memory.buffer,p,cap).set(bytes)
     n=core.fixture_input(suite,bytes.length,p,cap)
   }else n=id===undefined?core.case_list(suite,p,cap):core.fixture_plan(suite,id,p,cap)
   assert(n>0&&n<=cap,'missing suite '+suite)
   const data=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(new Uint8Array(core.memory.buffer,p,n)))
   if(id!==undefined)return data
   assert(Array.isArray(data)&&data.length===core.case_count(suite),'incomplete suite '+suite)
   return data
 }finally{core.blood_free(p,cap)}
}
export const caseNames=suite=>inventory(suite)
export const fixtureInput=(suite,key)=>inventory(suite,key)

// Plans name private folders, never their parent or an executable.
// Allocate once per test, outside the asynchronous replay loop.
export function isolated(suite,setup){
 contracts(suite,(t,i)=>{
   const {prefix,canonical,home,bare,install,settings,timeout,group}=inventory(suite,i)
   const open=()=>{
     assert(/^[a-zA-Z0-9 '-]+$/.test(prefix))
     const dir=mkdtempSync(join(tmpdir(),prefix))
     t.after(()=>rmSync(dir,{recursive:true,force:true}))
     return canonical?realpathSync(dir):dir
   }
   const cwd=prefix?open():undefined
   if(home){
     assert(cwd&&/^(?:[a-z]+|\.)$/.test(home))
     settings.FMP_HOME=join(cwd,home)
   }
   const allowed=/^FMP_(?:PERSON|PROJECT|PROFILE|HOME|HOST|MODEL|ENVIRONMENT|ATTACH_HANDOFF|DEV_PROGRESS|PRESTART_NODE|FAST_GROUPS|OVERLAP_CHECKS|STREAM_CHECKS)$/
   assert(Object.keys(settings).every(key=>allowed.test(key)))
   const env=bare?{PATH:process.env.PATH}:{...process.env}
   if(bare&&cwd)env.HOME=cwd
   Object.assign(env,settings)
   if(install){
     const prior=Object.keys(settings).map(k=>[k,process.env[k]])
     t.after(()=>{for(const [k,v] of prior)if(v===undefined)delete process.env[k];else process.env[k]=v})
     Object.assign(process.env,settings)
   }
   const call=(args,input,over,dir=cwd)=>runCLI(typeof args==='string'?args.split(' '):args,
     typeof input==='string'?input:JSON.stringify(input),{cwd:dir,env:{...env,...over},timeout})
   return setup({suite,cwd,home:settings.FMP_HOME,env,call,open,group,settings,timeout,bare},i,t)
 })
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
