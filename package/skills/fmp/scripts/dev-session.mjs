// Trusted local controller, one process per worktree. No listener or automatic model execution.
import {isAbsolute} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {development,checkGroup} from './development.mjs'
import {strictRecord} from './strict-record.mjs'
import {streamJSON} from './live.mjs'
import {need,sessionOperation,overlapReview} from './dev-workspace.mjs'
import {memoryPolicy} from './memory-port.mjs'
const valid=v=>Array.isArray(v)&&v.length&&v.length<=128&&v.every(s=>typeof s==='string'&&s.length<=2048&&!s.includes('\0'))
export function repositoryRoute(name,phase){
 return typeof name==='string'?memoryPolicy(111,{name,phase:typeof phase==='string'?phase:''}):'hold'
}
export async function session(spec){
 const config=JSON.parse(spec??'[]')
 const grouped=!Array.isArray(config)
 const allowed=grouped?config.commands:config
 if(grouped)need(Object.keys(config).sort().join(' ')==='commands parallel readOnly'&&Number.isInteger(config.parallel)&&config.parallel>=1&&config.parallel<=8&&Array.isArray(config.readOnly)&&config.readOnly.length<=64&&config.readOnly.every(cmd=>valid(cmd)&&allowed.some(a=>isDeepStrictEqual(a,cmd))),'Explicit read-only task checks required')
 need(Array.isArray(allowed)&&allowed.length<=64&&allowed.every(cmd=>valid(cmd)&&isAbsolute(cmd[0])),'Supply a list of trusted absolute test commands')
 const pool=grouped&&process.env.FMP_PRESTART_NODE==='1'?(await import('./dev-reserve.mjs')).reservationPool(config):null
 const stream=pool&&process.env.FMP_STREAM_CHECKS==='1'
 const tests=new Map()
 const early=pool&&process.env.FMP_OVERLAP_CHECKS==='1'
 const fast=early&&process.env.FMP_FAST_GROUPS==='1'
 const options={grouped,early:!!early,fast:!!fast,stream:!!stream}
 try{
 if(early)pool.prepareSuite()
 else pool?.fill()
 await streamJSON(async raw=>{
  const row=strictRecord(raw)
  need(row&&Object.keys(row).sort().join(' ')==='args input'&&valid(row.args)&&row.input&&typeof row.input==='object'&&!Array.isArray(row.input),'Missing command or payload')
  const {args,input}=row
  const phase=args[0]==='run'||args[0]==='group'?args[1]:undefined
  const step=memoryPolicy(111,{...options,name:args[0],phase,count:args.length})
  if(step.route==='group'){
   const progress=observed=>{
    if(process.env.FMP_DEV_PROGRESS==='1'){
     process.stderr.write(JSON.stringify({event:'group-progress',revision:input.revision,phase:args[1],observed,total:input.jobs.length,provisional:true,permission:false})+'\n')
    }
   }
   return checkGroup(args[1],input,config,progress,pool).then(async result=>{
    if(stream&&!result.failed&&step.red){
     for(const j of input.jobs)tests.set(j.id,j.argv)
    }
    if(pool){
     if(!fast||result.failed)await pool.close()
     if(!result.failed&&!step.confirm)pool.fill()
     else if(early&&!result.failed)pool.prepareSuite()
    }
    return JSON.stringify({state:result.failed?'failed':'recorded',result})
   },async error=>{if(pool)await pool.close();throw error})
  }
  const {route,split}=step
  const cmd=split?args.slice(split+1):null
  if(args[0]==='run')need(split&&args[split]==='--'&&allowed.some(a=>isDeepStrictEqual(a,cmd)),'Test is outside this session')
  // Align before the synchronous evidence scope when streaming. Always
  // read current Git state at the final boundary.
  const align=()=>step.suite?pool.align([cmd]):pool.leaveRoom(cmd)
  if(stream&&step.prepare)await align()
  const execute=async()=>{
   if(!stream&&step.prepare)await align()
   const slot=step.reserve?pool.take(cmd):null
   let result
   try{
    const pending=sessionOperation(()=>development(args,input,process.cwd(),Boolean(pool),slot,fast?pool:null),route==='compare')
    if(step.baseline&&slot&&pending instanceof Promise)pool.fill(1)
    result=await pending
    if(step.retry&&input.pass===false)await pool.prepareRetry(tests.get(input.id))
    if(step.baseline){
     if(!slot||result.check?.exit)await pool.close()
     if(!result.check?.exit)pool.fill()
    }
   }finally{if(slot)await slot.close()}
   return JSON.stringify({state:result.check?.exit&&!step.red?'failed':'recorded',result})
  }
  return route==='compare'?execute():overlapReview(args[0],execute)
 })
 }finally{if(pool)await pool.close()}
}
