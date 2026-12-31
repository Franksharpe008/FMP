// Trusted local controller, one process per worktree. No listener or automatic model execution.
import {isAbsolute} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {development,checkGroup} from './development.mjs'
import {strictRecord} from './strict-record.mjs'
import {streamJSON} from './live.mjs'
import {need,sessionOperation,overlapReview} from './dev-workspace.mjs'
const actions=new Set(['status','history','board','packet','branch-packet','handoff','verify-handoff','diagnose','design','plan','approve','run','dispatch','claim','review','respond','debug','reopen','branch-review','finish','park'])
const valid=v=>Array.isArray(v)&&v.length&&v.length<=128&&v.every(s=>typeof s==='string'&&s.length<=2048&&!s.includes('\0'))
// Small, closed choices for a trusted host. Only intermediate actions can use
// native metadata. The command allowlist and all evidence gates still apply.
const routine=new Set(['board','plan','dispatch','claim','respond','review','packet','reopen','debug'])
const phases=new Set(['red','green','refactor','confirm'])
export function repositoryRoute(action,phase){
 if(!actions.has(action))return 'hold'
 if(routine.has(action)||(action==='run'&&phases.has(phase)))return 'compare'
 return 'git'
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
 try{
 if(early)pool.prepareSuite()
 else pool?.fill()
 await streamJSON(async raw=>{
  const row=strictRecord(raw)
  need(row&&Object.keys(row).sort().join(' ')==='args input'&&valid(row.args)&&row.input&&typeof row.input==='object'&&!Array.isArray(row.input),'Missing command or payload')
  const {args,input}=row
  if(args[0]==='group'){
   need(grouped&&args.length===2,'Grouped checks are opt-in')
   const progress=observed=>{
    if(process.env.FMP_DEV_PROGRESS==='1'){
     process.stderr.write(JSON.stringify({event:'group-progress',revision:input.revision,phase:args[1],observed,total:input.jobs.length,provisional:true,permission:false})+'\n')
    }
   }
   return checkGroup(args[1],input,config,progress,pool).then(async result=>{
    if(stream&&!result.failed&&args[1]==='red'){
     for(const j of input.jobs)tests.set(j.id,j.argv)
    }
    if(pool){
     if(!fast||result.failed)await pool.close()
     if(!result.failed&&args[1]!=='confirm')pool.fill()
     else if(early&&!result.failed)pool.prepareSuite()
    }
    return JSON.stringify({state:result.failed?'failed':'recorded',result})
   },async error=>{if(pool)await pool.close();throw error})
  }
  const route=repositoryRoute(args[0],args[1])
  need(route!=='hold','Unsupported session command')
  if(args[0]==='run'){
   const split=['baseline','verify'].includes(args[1])?2:3
   need(args[split]==='--'&&allowed.some(cmd=>isDeepStrictEqual(cmd,args.slice(split+1))),'Test is outside this session')
  }else need(args.length===(args[0]==='packet'?2:1),'Unexpected arguments')
  // Git CLI is authoritative at final boundary. Never memoize branch, file or test state.
  // Align reservations before reading Git. No await is allowed between
  // entering the synchronous evidence scope and reading its observations.
  const suite=early&&args[0]==='run'&&['baseline','verify'].includes(args[1])
  const single=fast&&args[0]==='run'&&!suite
  if(stream&&single)await pool.leaveRoom(args.slice(4))
  if(stream&&fast&&suite)await pool.align([args.slice(3)])
  const execute=async()=>{
   if(!stream&&single)await pool.leaveRoom(args.slice(4))
   if(!stream&&fast&&suite)await pool.align([args.slice(3)])
   const slot=suite?pool.take(args.slice(3)):single?pool.take(args.slice(4)):null
   let result
   try{
    const pending=sessionOperation(()=>development(args,input,process.cwd(),Boolean(pool),slot,fast?pool:null),route==='compare')
    if(suite&&slot&&args[1]==='baseline'&&pending instanceof Promise)pool.fill(1)
    result=await pending
    if(stream&&fast&&args[0]==='review'&&input.pass===false)await pool.prepareRetry(tests.get(input.id))
    if(suite&&args[1]==='baseline'){
     if(!slot||result.check?.exit)await pool.close()
     if(!result.check?.exit)pool.fill()
    }
   }finally{if(slot)await slot.close()}
   return JSON.stringify({state:result.check?.exit&&args[1]!=='red'?'failed':'recorded',result})
  }
  return route==='compare'?execute():overlapReview(args[0],execute)
 })
 }finally{if(pool)await pool.close()}
}
