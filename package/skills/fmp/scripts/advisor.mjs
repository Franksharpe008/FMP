// FMP · Frank Sharpe · MIT. The host supplies the bytes, never a file path or command.
import {readFileSync} from 'node:fs'
export function need(ok,message){if(!ok)throw Error(message)}
let instance,shop
const encode=new TextEncoder()
const decode=new TextDecoder('utf-8',{fatal:true})
function local(){
  if(!instance){
    const mod=new WebAssembly.Module(readFileSync(new URL('./advisor.wasm',import.meta.url)))
    instance=new WebAssembly.Instance(mod).exports
    instance.__wasm_call_ctors?.()
  }
  return instance
}
export function advise(action,text,capacity=16384){
  return run(local(),'advise',action,text,capacity,action>=5?16777216:262144)
}
export function shopCall(action,text){
  if(!shop){
    shop=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(new URL('./shop.wasm',import.meta.url)))).exports
    shop.__wasm_call_ctors?.()
  }
  return run(shop,'shop_api',action,text,action===9||action===13||action===14?3145728:action>=10?1048576:32768,action>=10?16777216:2097152)
}
function run(core,method,action,text,capacity,limit){
  const packed=method==='advise'&&action===386
  if((packed?!(text instanceof Uint8Array):typeof text!=='string')||text.length>limit)throw Error('Give a shorter task')
  const bytes=packed?text:encode.encode(text)
  if(bytes.length>limit)throw Error('Give a shorter task')
  const length=Math.max(bytes.length,16)
  const src=core.blood_alloc(length,16)>>>0
  if(!src)throw Error('No local input buffer')
  try{
    const allocated=Math.max(capacity,128),dst=core.blood_alloc(allocated,16)>>>0
    if(!dst)throw Error('No local output buffer')
    try{
      new Uint8Array(core.memory.buffer,src,bytes.length).set(bytes)
      const count=core[method](action,src,bytes.length,dst,capacity)
      if(count<=0){
        const n=core.explain_failure(action,count,dst,allocated)
        if(n>0&&n<=allocated)throw Error(decode.decode(new Uint8Array(core.memory.buffer,dst,n)))
      }
      if(count<=0||count>capacity)throw Error('Check the local task input and size')
      const out=new Uint8Array(core.memory.buffer,dst,count)
      return packed?out.slice():JSON.parse(decode.decode(out))
    }finally{core.blood_free(dst,allocated)}
  }finally{core.blood_free(src,length)}
}

// Refuse lossy evidence at the host boundary. An absent or invalid time is
// a failed observation and must remain in the denominator.
export function measure(action,data,observations){
  const rows=new Set(observations)
  const text=JSON.stringify(data,function(k,value){
    if((k==='beforeMs'||k==='afterMs')&&rows.has(this)&&!Number.isFinite(value))return null
    if(['undefined','function','symbol'].includes(typeof value)||typeof value==='number'&&!Number.isFinite(value))
      throw Error('Expected a JSON result')
    return value
  })
  return shopCall(action,text)
}
