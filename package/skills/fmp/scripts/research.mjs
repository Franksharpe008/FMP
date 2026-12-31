// One finite local search. No scheduled service, arbitrary scripts or network.
import {spawn} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {memoryDirectory,readPrivate,resume} from './continuity.mjs'
import {digest,stableJSON} from './engine.mjs'
import {discover} from './discovery.mjs'
const self=fileURLToPath(import.meta.url)
function scope(root){
 const row=resume(root)
 return digest(stableJSON([row.project,row.person?.revision||null,row.work?.revision||null,process.env.FMP_PROFILE||'default']))
}
function address(root,job){
 if(!/^[a-f0-9-]{36}$/.test(job))throw Error('Invalid job')
 const project=resume(root).project
 return path.join(memoryDirectory(),'job-'+digest(stableJSON([project,process.env.FMP_PROFILE||'default',job]))+'.json')
}
export function status(root,job){
 const row=readPrivate(address(root,job))
 if(!row)throw Error('Unknown local job')
 if(row.state==='queued'&&Date.now()-row.created>20000)return {state:'interrupted'}
 return row
}
export async function launch(root,spec){
 const job=randomUUID(),file=address(root,job),created=Date.now()
 const key=scope(root)
 fs.writeFileSync(file,JSON.stringify({state:'queued',created}),{flag:'wx',mode:0o600})
 const env=Object.fromEntries(['HOME','USERPROFILE','FMP_PERSON','FMP_HOME','FMP_PROFILE','FMP_PROJECT'].flatMap(k=>process.env[k]?[[k,process.env[k]]]:[]))
 const child=spawn(process.execPath,[self,job,key],{stdio:['pipe','ignore','ignore'],detached:true,env,cwd:root})
 await new Promise((ok,bad)=>{
  child.on('error',bad)
  child.stdin.on('error',bad)
  child.stdin.end(JSON.stringify(spec),ok)
 })
 child.unref()
 return {job,state:'queued'}
}
if(process.argv[1]===self){
 const [job,key]=process.argv.slice(2),root=process.cwd()
 const file=address(root,job),tmp=file+'.new'
 const original=readPrivate(file)
 if(original?.state!=='queued')throw Error('No pending job')
 let summary
 try{
  const chunks=[]
  for await(const line of process.stdin)chunks.push(line)
  if(scope(root)!==key)throw Error('Scope changed')
  const result=discover(root,JSON.parse(Buffer.concat(chunks).toString('utf8')))
  summary={state:'finished',result}
 }catch{summary={state:'rejected',reason:'Check inputs, stale context and constraints using the foreground command.'}}
 fs.writeFileSync(tmp,JSON.stringify({created:original.created,finished:Date.now(),...summary}),{flag:'wx',mode:0o600})
 fs.renameSync(tmp,file)
}
