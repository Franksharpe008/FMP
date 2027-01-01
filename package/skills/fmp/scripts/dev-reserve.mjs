// Frank Sharpe · MIT. A reservation never handles a second task.
// Only the trusted host opts in. Child scripts are trusted, not sandboxed.
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {realpathSync} from 'node:fs'
import {worktree} from './dev-workspace.mjs'
const gate=fileURLToPath(new URL('./dev-gate.cjs',import.meta.url))
export function reserveOne(root,argv){
 if(process.env.NODE_OPTIONS||process.env.NODE_PATH||argv.length!==2||
   !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*\.cjs$/.test(argv[1])||realpathSync(argv[0])!==process.execPath)return null
 const expected=JSON.stringify(argv)
 const cwd=realpathSync(root)
 let child,spent=false,finished=false
 const ready=performance.now()
 const done=new Promise(resolve=>{
  child=execFile(argv[0],['--require',gate,argv[1]],{cwd,shell:false,encoding:'utf8',maxBuffer:4194304,timeout:90000,killSignal:'SIGKILL'},(err,out,log)=>{
   finished=true
   resolve({err,out,log})
  })
  child.stdin?.on('error',()=>{if(!finished)child.kill('SIGKILL')})
 })
 const close=()=>{if(!finished)child.kill('SIGKILL');return done}
 return {close,async run(where,command){
  if(spent||finished||realpathSync(where)!==cwd||JSON.stringify(command)!==expected){
   await close()
   throw Error('Inactive or mismatched test reservation')
  }
  spent=true
  child.stdin.end(Buffer.of(1))
  const {err,out,log}=await done
  if(err&&(err.signal||err.killed||!Number.isInteger(err.code)||err.code<1||err.code===113))throw Error('Reserved runtime stopped')
  return {exit:err?.code??0,log:out+'\n'+log,elapsedMs:Math.round(performance.now()-ready),launcher:'single-use'}
 }}
}
export function reservationPool(policy){
 const waiting=new Map(),commands=new Map(policy.commands.map(c=>[JSON.stringify(c),c]))
 const keys=[...commands.keys()]
 const index=cmd=>keys.indexOf(JSON.stringify(cmd))
 const readOnly=policy.readOnly.map(index),parallel=policy.parallel
 const plan=(mode,targets=[],active=0)=>worktree(116,{mode,count:keys.length,parallel,readOnly,waiting:[...waiting.keys()],targets,active})
 function remove(i){
  const slot=waiting.get(i)
  waiting.delete(i)
  return slot
 }
 async function stop(list){await Promise.all(list.map(i=>remove(i).close()))}
 function warm({start,cap}){
  for(const i of start){
   if(waiting.size>=cap)break
   if(waiting.has(i))continue
   let slot
   try{slot=reserveOne(process.cwd(),commands.get(keys[i]))}catch{continue}
   if(slot)waiting.set(i,slot)
  }
 }
 async function prepareRetry(argv){
  if(!argv)return
  const next=plan('retry',[index(argv)])
  await stop(next.stop)
  warm(next)
 }
 return {prepareRetry,take:cmd=>remove(index(cmd)),close:()=>stop([...waiting.keys()]),
  fill:(active=0)=>warm(plan('fill',[],active)),prepareSuite:()=>warm(plan('suite')),
  align:commands=>stop(plan('align',commands.map(index)).stop),
  leaveRoom:cmd=>stop(plan('room',[index(cmd)]).stop)}
}
