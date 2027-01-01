// Frank Sharpe · MIT. By-construction labels, independent of the audit implementation.
export const plan=Object.freeze({
  presets:['shipping','sound','publishing'],
  stages:{calibration:[0,1,2,3,4,5],validation:[6,7,8,9,10,11],reserved:[12,13,14,15,16,17,18,19,20,21,22,23]},
  models:['qwen3:4b','pluely-liquid:2.6b'],
  seed:642173
})
import {readFileSync} from 'node:fs'
const binary=readFileSync(new URL('./fixtures.wasm',import.meta.url))
const core=new WebAssembly.Instance(new WebAssembly.Module(binary)).exports
core.__wasm_call_ctors?.()
const encode=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true})
export function sample(action,data,cap=16384){
 const src=encode.encode(JSON.stringify(data)),total=src.length+cap
 const ptr=core.blood_alloc(total,16)>>>0
 if(!ptr)throw Error('No memory for fixture')
 try{
  new Uint8Array(core.memory.buffer,ptr,src.length).set(src)
  const out=ptr+src.length,n=core.draw(action,ptr,src.length,out,cap)
  if(n<=0||n>cap)throw Error('Unknown fixture')
  return JSON.parse(decode.decode(new Uint8Array(core.memory.buffer,out,n)))
 }finally{core.blood_free(ptr,total)}
}
export function casesFor(kind,n,seed=plan.seed){
 if(!plan.presets.includes(kind)||!Number.isSafeInteger(n)||n<0)throw Error('Unknown fixture')
 return sample(1,{kind,n,seed:seed>>>0})
}
export function factory(seed){
 let state=seed>>>0
 return size=>{
  const result=sample(2,{seed:state,size},size>101?4194304:65536)
  state=result.seed
  return result
 }
}
export const request='Check a batch against expected records. Use exact case-sensitive IDs. For each missing expected ID flag missing. For an extra ID flag unexpected. Flag duplicate on repeated IDs. A single matched row with a different run is stale. For the same run but different value report protected if keep is true, otherwise wrong. Return JSON with a findings array of strings in the form code|id, one per problem. Empty array if clean.'
export const advice='Reconcile IDs in both directions first. Then compare run before value. Inspect held values separately. Check your list for omissions and extra findings.'
