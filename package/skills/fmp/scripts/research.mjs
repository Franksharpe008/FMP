// One finite local search. No scheduled service, arbitrary scripts or network.
import {spawn} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {memoryDirectory,readPrivate,resume} from './continuity.mjs'
import {hash} from './history.mjs'
import {memoryPolicy as policy} from './memory-port.mjs'
import {discover} from './discovery.mjs'
const self=fileURLToPath(import.meta.url)
function address(root,job){
 if(!/^[a-f0-9-]{36}$/.test(job))throw Error('Invalid job')
 const {project,person,work}=resume(root),profile=process.env.FMP_PROFILE||'default'
 return {file:path.join(memoryDirectory(),'job-'+hash([project,profile,job])+'.json'),
  key:hash([project,person?.revision||null,work?.revision||null,profile])}
}
export function status(root,job){
 const row=readPrivate(address(root,job).file)
 return policy(475,{op:'status',present:!!row,state:row?.state,age:Date.now()-row?.created})??row
}
export async function launch(root,spec){
 const job=randomUUID(),{file,key}=address(root,job)
 const {queued,keys}=policy(475,{op:'launch',now:Date.now()})
 fs.writeFileSync(file,JSON.stringify(queued),{flag:'wx',mode:0o600})
 const env=Object.fromEntries(keys.filter(k=>process.env[k]).map(k=>[k,process.env[k]]))
 const child=spawn(process.execPath,[self,job,key],{stdio:['pipe','ignore','ignore'],detached:true,env,cwd:root})
 await new Promise((ok,bad)=>{
  child.on('error',bad)
  child.stdin.on('error',bad)
  child.stdin.end(JSON.stringify(spec),ok)
 })
 child.unref()
 return {job,state:queued.state}
}
if(process.argv[1]===self){
 const [job,key]=process.argv.slice(2),root=process.cwd()
 const {file}=address(root,job),tmp=file+'.new'
 const original=readPrivate(file)
 policy(475,{op:'begin',state:original?.state})
 let result
 try{
  const chunks=[]
  for await(const line of process.stdin)chunks.push(line)
  if(address(root,job).key===key)result=discover(root,JSON.parse(Buffer.concat(chunks).toString('utf8')))
 }catch{}
 const summary=policy(475,{op:'finish',created:original.created,now:Date.now(),ok:!!result})
 fs.writeFileSync(tmp,JSON.stringify({...summary,result}),{flag:'wx',mode:0o600})
 fs.renameSync(tmp,file)
}
