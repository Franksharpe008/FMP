// Frank Sharpe · MIT. A reservation never handles a second task.
// Only the trusted host opts in. Child scripts are trusted, not sandboxed.
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import {worktree,testOptions,observation} from './dev-workspace.mjs'
// All test children share the same execution limits. Only a reserved child
// waits for activation, and its final observation is consumed exactly once.
export function startCheck(root,argv,reserved=false){
 const start=performance.now()
 let child,finished=false
 const done=new Promise(resolve=>{
  child=execFile(argv[0],argv.slice(1),testOptions(root),(err,out,log)=>{
   finished=true
   resolve({err,out,log})
  })
 })
 const close=()=>{if(!finished)child.kill('SIGKILL');return done}
 if(reserved)child?.stdin?.on('error',close)
 else child?.stdin?.end()
 return {close,get finished(){return finished},async observe(){
  if(reserved)child.stdin.end(Buffer.of(1))
  const {err:error,out:stdout,log:stderr}=await done
  return observation(start,{error,stdout,stderr,status:error?.code},true,reserved)
 }}
}
const gate=fileURLToPath(new URL('./dev-gate.cjs',import.meta.url))
export function reserveOne(root,argv){
 if(process.env.NODE_OPTIONS||process.env.NODE_PATH||argv.length!==2||
   !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*\.cjs$/.test(argv[1])||fs.realpathSync(argv[0])!==process.execPath)return null
 const expected=JSON.stringify(argv)
 const cwd=fs.realpathSync(root)
 const slot=startCheck(cwd,[argv[0],'--require',gate,argv[1]],true)
 let spent=false
 return {close:slot.close,async run(where,command){
  if(spent||slot.finished||fs.realpathSync(where)!==cwd||JSON.stringify(command)!==expected){
   await slot.close()
   throw Error('Inactive or mismatched test reservation')
  }
  spent=true
  return {...await slot.observe(),launcher:'single-use'}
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
