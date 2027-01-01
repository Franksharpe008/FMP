// FMP · Frank Sharpe · MIT. The host supplies the bytes, never a file path or command.
import {readFileSync} from 'node:fs'
let instance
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
  const limit=action>=5?16777216:262144
  if(typeof text!=='string'||text.length>limit)throw Error('Give a shorter task')
  const bytes=encode.encode(text)
  if(bytes.length>limit)throw Error('Give a shorter task')
  const core=local(),length=Math.max(bytes.length,16)
  const src=core.blood_alloc(length,16)>>>0
  if(!src)throw Error('No local input buffer')
  try{
    const dst=core.blood_alloc(capacity,16)>>>0
    if(!dst)throw Error('No local output buffer')
    try{
      new Uint8Array(core.memory.buffer,src,bytes.length).set(bytes)
      const count=core.advise(action,src,bytes.length,dst,capacity)
      if(count===-5)throw Error('Cyclic or unknown dependency')
      if(count<=0||count>capacity)throw Error('Check the local task input and size')
      return JSON.parse(decode.decode(new Uint8Array(core.memory.buffer,dst,count)))
    }finally{core.blood_free(dst,capacity)}
  }finally{core.blood_free(src,length)}
}
