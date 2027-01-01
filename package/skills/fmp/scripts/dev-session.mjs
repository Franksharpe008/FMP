// Trusted local controller, one process per worktree. No listener or automatic model execution.
import {isAbsolute} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {development,checkGroup} from './development.mjs'
import {strictRecord} from './strict-record.mjs'
import {streamJSON} from './live.mjs'
import {need,worktree,readerFlags,sessionOperation,overlapReview} from './dev-workspace.mjs'
import {memoryPolicy} from './memory-port.mjs'
const valid=v=>Array.isArray(v)&&v.length&&v.length<=128&&v.every(s=>typeof s==='string'&&s.length<=2048&&!s.includes('\0'))
export function repositoryRoute(name,phase){
 return typeof name==='string'?memoryPolicy(111,{name,phase:typeof phase==='string'?phase:''}):'hold'
}
export async function session(spec){
 const config=JSON.parse(spec??'[]')
 const grouped=!Array.isArray(config)
 const allowed=grouped?config.commands:config
 const trusted=cmd=>allowed.some(a=>isDeepStrictEqual(a,cmd))
 const count=(list,check)=>Array.isArray(list)&&(list.length>64||list.every(cmd=>valid(cmd)&&check(cmd)))?list.length:null
 const options=worktree(367,{grouped,commands:count(allowed,cmd=>isAbsolute(cmd[0])),
  keys:grouped?Object.keys(config).sort().join(' '):'',parallel:config.parallel,readOnly:count(config.readOnly,trusted),
  prestart:process.env.FMP_PRESTART_NODE==='1',...readerFlags()})
 const {stream,early,fast}=options,tests=new Map()
 const pool=options.pool?(await import('./dev-reserve.mjs')).reservationPool(config):null
 try{
 if(early)pool.prepareSuite()
 else pool?.fill()
 await streamJSON(async raw=>{
  const row=strictRecord(raw)
  need(row&&Object.keys(row).sort().join(' ')==='args input'&&valid(row.args)&&row.input&&typeof row.input==='object'&&!Array.isArray(row.input),'Missing command or payload')
  const {args,input}=row
  const phase=args[0]==='run'||args[0]==='group'?args[1]:undefined
  const step=memoryPolicy(111,{...options,name:args[0],phase,count:args.length})
  async function finish(result,slot){
   const {state,remember,close,fill,suite}=worktree(368,{options,step,slot:!!slot,failed:!!result.failed,exit:!!result.check?.exit})
   if(remember)for(const j of input.jobs)tests.set(j.id,j.argv)
   if(close)await pool.close()
   if(fill)pool.fill()
   if(suite)pool.prepareSuite()
   return JSON.stringify({state,result})
  }
  if(step.route==='group'){
   const progress=observed=>{
    if(process.env.FMP_DEV_PROGRESS==='1'){
     process.stderr.write(JSON.stringify({event:'group-progress',revision:input.revision,phase:args[1],observed,total:input.jobs.length,provisional:true,permission:false})+'\n')
    }
   }
   return checkGroup(args[1],input,config,progress,pool).then(finish,async error=>{if(pool)await pool.close();throw error})
  }
  const {route,split}=step
  const cmd=split?args.slice(split+1):null
  if(args[0]==='run')need(split&&args[split]==='--'&&trusted(cmd),'Test is outside this session')
  // Align before the synchronous evidence scope when streaming. Always
  // read current Git state at the final boundary.
  const align=()=>step.suite?pool.align([cmd]):pool.leaveRoom(cmd)
  if(stream&&step.prepare)await align()
  const execute=async()=>{
   if(!stream&&step.prepare)await align()
   const slot=step.reserve?pool.take(cmd):null
   try{
    const pending=sessionOperation(()=>development(args,input,process.cwd(),Boolean(pool),slot,fast?pool:null),route==='compare')
    if(step.baseline&&slot&&pending instanceof Promise)pool.fill(1)
    const result=await pending
    if(step.retry&&input.pass===false)await pool.prepareRetry(tests.get(input.id))
    return await finish(result,slot)
   }finally{if(slot)await slot.close()}
  }
  return route==='compare'?execute():overlapReview(args[0],execute)
 })
 }finally{if(pool)await pool.close()}
}
