// FMP · Frank Sharpe · MIT. The host supplies the bytes, never a file path or command.
import {readFileSync} from 'node:fs'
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
  return run(shop,'shop_api',action,text,action===9?3145728:action>=10?1048576:32768,action>=10?16777216:2097152)
}
function run(core,method,action,text,capacity,limit){
  if(typeof text!=='string'||text.length>limit)throw Error('Give a shorter task')
  const bytes=encode.encode(text)
  if(bytes.length>limit)throw Error('Give a shorter task')
  const length=Math.max(bytes.length,16)
  const src=core.blood_alloc(length,16)>>>0
  if(!src)throw Error('No local input buffer')
  try{
    const dst=core.blood_alloc(capacity,16)>>>0
    if(!dst)throw Error('No local output buffer')
    try{
      new Uint8Array(core.memory.buffer,src,bytes.length).set(bytes)
      const count=core[method](action,src,bytes.length,dst,capacity)
      if(method==='shop_api'&&count===-6)throw Error('Search incomplete. Hold for review.')
      if(method==='shop_api'&&count===-7)throw Error('Duplicate observation. Start another attempt for retries')
      if(method==='shop_api'&&action===11&&count<=0)throw Error('Invalid creative comparison. Check the descriptions and their IDs.')
      if(method==='shop_api'&&action===10&&count<=0)throw Error('Invalid studio input. Check the project, artifact revisions, criteria and observations.')
      if(method==='shop_api'&&action===9&&count<=0)throw Error('Invalid benchmark. Check inputs, repeats, held-out cases and paired observations.')
      if(method==='shop_api'&&action>=6&&count<=0)throw Error('Invalid, changed or incomplete shift. Check the current request.')
      if(method==='shop_api'&&count<=0)throw Error('Invalid or stale schedule. Check revision, machine conflicts and operation times.')
      if(count===-5)throw Error('Cyclic or unknown dependency')
      if(count<=0||count>capacity)throw Error('Check the local task input and size')
      return JSON.parse(decode.decode(new Uint8Array(core.memory.buffer,dst,count)))
    }finally{core.blood_free(dst,capacity)}
  }finally{core.blood_free(src,length)}
}
