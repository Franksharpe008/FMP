// First Motion Protocol · Frank Sharpe · MIT. Test data only, independent of both builds.
import {readFileSync} from 'node:fs'
const module=new WebAssembly.Module(readFileSync(new URL('./verification.wasm',import.meta.url)))
export function draw(mode,catalog=null){
 const core=new WebAssembly.Instance(module).exports
 core.__wasm_call_ctors?.()
 const source=new TextEncoder().encode(JSON.stringify(catalog))
 const capacity=8*1024*1024
 const ptr=core.blood_alloc(source.length+capacity,16)>>>0
 if(!ptr)throw Error('No memory for verification inputs')
 try{
  new Uint8Array(core.memory.buffer,ptr,source.length).set(source)
  const out=ptr+source.length
  const n=core.draw(mode,ptr,source.length,out,capacity)
  if(n<=0||n>capacity)throw Error('Invalid verification draw '+mode)
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(core.memory.buffer,out,n)))
 }finally{core.blood_free(ptr,source.length+capacity)}
}
