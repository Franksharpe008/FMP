import fs from 'node:fs'
import core from './core.cjs'
import {once} from 'node:events'
import {advise} from './advisor.mjs'
// The grammar check keeps only the last duplicate. Compare all wire fields
// with the surviving object keys. A slice may split Unicode, never ASCII
// punctuation. Four million UTF-16 units always fit the existing byte cap.
export function strictRecord(raw){
 const result=JSON.parse(raw),stack=[result],size=4194304
 let state=500,count=0
 for(let i=0;i<raw.length;i+=size){
  const {next,fields}=advise(state,raw.slice(i,i+size))
  state=next
  count+=fields
 }
 while(stack.length){
  const row=stack.pop()
  if(!row||typeof row!=='object')continue
  const values=Array.isArray(row)?row:Object.values(row)
  if(values!==row)count-=values.length
  for(const value of values)if(value&&typeof value==='object')stack.push(value)
 }
 if(count)throw Error('Duplicate JSON field')
 return result
}

export function readInput(file,cap,fatal,invalid='Supply a regular file within the size limit',changed='File changed during read'){
  const stat=fs.statSync(file)
  if(!fatal){
    if(stat.size>cap)throw Error('File exceeds 2 MiB')
    return fs.readFileSync(file,'utf8')
  }
  if(!stat.isFile()||stat.size>cap)throw Error(invalid)
  const bytes=fs.readFileSync(file)
  if(bytes.length>cap)throw Error(changed)
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes)
}

export async function stdin(strict=false,cap=2097152){
  const chunks=[]
  let n=0
  for await (const b of process.stdin) {
    n+=b.length
    if(n>cap)throw Error('Input exceeds 2 MiB')
    chunks.push(b)
  }
  return strict?new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)):Buffer.concat(chunks).toString('utf8')
}

// Prompt-only hooks ignore malformed input and never open a workspace.
export async function promptHook(action,read){
  let result={}
  try{
    const text=read(strictRecord(await stdin(true,1048576)))
    if(typeof text==='string'&&text.length<=32768)
      result=(await import('./task-entry.mjs')).promptCue(text,action)
  }catch{}
  process.stdout.write(JSON.stringify(result)+'\n')
}

export async function sendLine(s){
 if(!process.stdout.write(s+'\n'))await once(process.stdout,'drain')
}

// The buffer belongs to a single stream. Saturate the length while draining
// an oversized record so a long input cannot wrap the native count.
export async function readLines(bridge,handle){
 let parts=[],n=0
 for await(const chunk of process.stdin){
  let start=0
  while(start<chunk.length){
   const end=chunk.indexOf(10,start),stop=end<0?chunk.length:end
   n=Math.min(2147483647,n+stop-start)
   const step=core.input_frame(+bridge,n,+(end>=0))
   if(step<0)throw Error('Input exceeds 2 MiB on one line')
   if(step<=1)parts.push(chunk.subarray(start,stop))
   else parts=[]
   if(end<0)break
   if(step===1)await handle(Buffer.concat(parts,n))
   if(step===3)await handle(null)
   parts=[];n=0;start=end+1
  }
 }
 const end=core.input_frame(+bridge,n,2)
 if(end<0)throw Error('Terminate each request with a newline')
 if(end===1)await handle(Buffer.concat(parts,n))
}
