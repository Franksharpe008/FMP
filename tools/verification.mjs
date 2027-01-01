// First Motion Protocol · Frank Sharpe · MIT. Comparison harness, independent of both builds.
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {pathToFileURL} from 'node:url'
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

export const implementations=(base,here='.')=>async name=>{
 const load=dir=>import(pathToFileURL(join(dir,'package/skills/fmp/scripts',name+'.mjs')))
 return [await load(base),await load(here)]
}

export function measure(work,run,rows) {
 const {schedule,name,label}=draw(11,{work,count:rows?.length??0})
 const samples=[[],[]]
 for(const {side,retain} of schedule.visits){
  const start=performance.now()
  if(name){
   const impl=run[side]
   for(const row of rows)impl[name](row)
  }else run(side,schedule.passes)
  if(retain)samples[side].push(performance.now()-start)
 }
 const medians=draw(12,{work,samples}).map(([i,j],s)=>
  j===undefined?samples[s][i]:(samples[s][i]+samples[s][j])/2)
 if(label)console.log(label,medians)
 return medians
}
