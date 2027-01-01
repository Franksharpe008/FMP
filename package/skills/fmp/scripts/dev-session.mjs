// Trusted local controller, one process per worktree. No listener or automatic model execution.
import {isAbsolute} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {development,checkGroup} from './development.mjs'
import {strictRecord} from './strict-record.mjs'
import {streamJSON} from './live.mjs'
import {keys,need,worktree,validCommand,readerFlags,sessionOperation,overlapReview} from './dev-workspace.mjs'
import {dict,memoryPolicy} from './memory-port.mjs'
export function repositoryRoute(name,phase){
 return typeof name==='string'?memoryPolicy(111,{name,phase:typeof phase==='string'?phase:''}):'hold'
}
export async function session(spec){
 const config=JSON.parse(spec??'[]')
 const grouped=!Array.isArray(config)
 const allowed=grouped?config.commands:config
 const trusted=cmd=>allowed.some(a=>isDeepStrictEqual(a,cmd))
 const count=(list,check)=>Array.isArray(list)&&(list.length>64||list.every(cmd=>validCommand(cmd)&&check(cmd)))?list.length:null
 const options=worktree(367,{grouped,commands:count(allowed,cmd=>isAbsolute(cmd[0])),
  keys:grouped?keys(config):'',parallel:config.parallel,readOnly:count(config.readOnly,trusted),
  prestart:process.env.FMP_PRESTART_NODE==='1',...readerFlags()})
 const {early,fast}=options,tests=new Map()
 const pool=options.pool?(await import('./dev-reserve.mjs')).reservationPool(config):null
 try{
 if(early)pool.prepareSuite()
 else pool?.fill()
 await streamJSON(async raw=>{
  const row=strictRecord(raw)
  need(keys(row)==='args input'&&validCommand(row.args)&&dict(row.input),'Missing command or payload')
  const {args,input}=row
  const phase=args[0]==='run'||args[0]==='group'?args[1]:undefined
  const step=worktree(571,{options,name:args[0],phase,count:args.length,
   revision:Number.isSafeInteger(input.revision)?input.revision:null,jobs:Array.isArray(input.jobs)?input.jobs.length:0,declined:input.pass===false})
  async function finish(result,slot){
   const {state,remember,close,fill,suite}=(step.group?result.failed:result.check?.exit)?step.failed:slot?step.passed:step.idle
   if(remember)for(const j of input.jobs)tests.set(j.id,j.argv)
   if(close)await pool.close()
   if(fill)pool.fill()
   if(suite)pool.prepareSuite()
   return JSON.stringify({state,result})
  }
  if(step.group){
   const notify=i=>{if(process.env.FMP_DEV_PROGRESS==='1')process.stderr.write(JSON.stringify(step.progress[i])+'\n')}
   return checkGroup(args[1],input,config,notify,pool).then(finish,async error=>{if(pool)await pool.close();throw error})
  }
  const {compare,split}=step
  const cmd=split?args.slice(split+1):null
  if(args[0]==='run')need(split&&args[split]==='--'&&trusted(cmd),'Test is outside this session')
  // Align before the synchronous evidence scope when streaming. Always
  // read current Git state at the final boundary.
  const align=()=>step.suite?pool.align([cmd]):pool.leaveRoom(cmd)
  if(step.before)await align()
  const execute=async()=>{
   if(step.inside)await align()
   const slot=step.reserve?pool.take(cmd):null
   try{
    const pending=sessionOperation(()=>development(args,input,process.cwd(),Boolean(pool),slot,fast?pool:null),compare)
    if(step.baseline&&slot&&pending instanceof Promise)pool.fill(1)
    const result=await pending
    if(step.retry)await pool.prepareRetry(tests.get(input.id))
    return await finish(result,slot)
   }finally{if(slot)await slot.close()}
  }
  return compare?execute():overlapReview(args[0],execute)
 })
 }finally{if(pool)await pool.close()}
}
