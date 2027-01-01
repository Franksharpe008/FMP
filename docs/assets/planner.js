// First Motion Protocol · Frank Sharpe · MIT
// A single local instance handles all five tools. Only the module URL goes on the wire.
;(()=>{
 const base=new URL('.',document.currentScript.src)
 const local=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true})
 let loaded,fallback
 function directFile(){
  if(!fallback)fallback=new Promise((resolve,reject)=>{
   const s=document.createElement('script')
   s.src=new URL('inspire.js',base)
   s.onload=()=>resolve(window.fmpFilePlan)
   s.onerror=()=>{fallback=null;reject(Error('Could not open the offline planner'))}
   document.head.append(s)
  })
  return fallback
 }
 async function start(){
  const response=await fetch(new URL('planner.wasm',base))
  if(!response.ok)throw Error('Could not load the planner')
  const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{})
  const core=instance.exports
  core.__wasm_call_ctors?.()
  return core
 }
 const capacity=65536
 function plan(core,text,variation){
  const input=local.encode(JSON.stringify({text,variation}))
  const size=Math.max(16,input.length),src=core.blood_alloc(size,16)>>>0
  if(!src)throw Error('Cannot reserve a brief')
  try{
   const dst=core.blood_alloc(capacity,16)>>>0
   if(!dst)throw Error('Cannot reserve an answer')
   try{
    new Uint8Array(core.memory.buffer,src,input.length).set(input)
    const n=core.advise(14,src,input.length,dst,capacity)
    if(n<=0||n>capacity)throw Error('Check the brief and try again')
    return JSON.parse(decode.decode(new Uint8Array(core.memory.buffer,dst,n)))
   }finally{core.blood_free(dst,capacity)}
  }finally{core.blood_free(src,size)}
 }
 window.fmpPlan=async(brief,variation=0)=>{
  if(typeof brief!=='string'||!brief.trim()||brief.length>32768)throw Error('Enter a short idea')
  if(!Number.isInteger(variation)||variation<0||variation>9999)throw Error('Choose a variation from 0 to 9999')
  if(location.protocol==='file:')return (await directFile())(brief,variation)
  loaded??=start().catch(()=>{loaded=null;return null})
  const core=await loaded
  if(!core)return (await directFile())(brief,variation)
  return plan(core,brief.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' '),variation)
 }
})()
