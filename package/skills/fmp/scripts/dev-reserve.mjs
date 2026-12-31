// Frank Sharpe · MIT. A reservation never handles a second task.
// Only the trusted host opts in. Child scripts are trusted, not sandboxed.
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {realpathSync} from 'node:fs'
import {resolve} from 'node:path'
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
 const waiting=new Map()
 const close=async()=>{
  const stopped=[...waiting.values()].map(w=>w.close())
  waiting.clear()
  await Promise.all(stopped)
 }
 function prepareSuite(){
  if(waiting.size)return
  const suite=policy.commands.find(a=>!policy.readOnly.some(b=>JSON.stringify(a)===JSON.stringify(b)))
  if(!suite)return
  let slot
  try{slot=reserveOne(process.cwd(),suite)}catch{return}
  if(slot)waiting.set(JSON.stringify(suite),slot)
 }
 function fill(active=0){
  const cap=Math.min(policy.parallel-active,policy.readOnly.length%policy.parallel||policy.parallel)
  for(const cmd of policy.readOnly){
   if(waiting.size>=cap)break
   const key=JSON.stringify(cmd)
   if(!waiting.has(key)){
    let slot
    try{slot=reserveOne(process.cwd(),cmd)}catch{continue}
    if(slot)waiting.set(key,slot)
   }
  }
 }
 function take(cmd){
  const key=JSON.stringify(cmd),slot=waiting.get(key)
  waiting.delete(key)
  return slot
 }
 // Match the earliest permitted commands before releasing any test. A
 // reserved slot can never consume a second job, even on a retry.
 async function align(commands){
  const keep=new Set(commands.slice(0,policy.parallel).map(c=>JSON.stringify(c)))
  const stops=[]
  for(const [key,slot]of waiting){
   if(!keep.delete(key)){waiting.delete(key);stops.push(slot.close())}
  }
  await Promise.all(stops)
 }
 async function leaveRoom(cmd){
  if(waiting.has(JSON.stringify(cmd))||waiting.size<policy.parallel)return
  const key=Array.from(waiting.keys()).at(-1)
  const slot=waiting.get(key)
  waiting.delete(key)
  await slot.close()
 }
 // A rejected review or an accepted response may tell us which test is
 // coming. Only the prior host-authorized command may be reserved. This
 // cannot release the test and never displaces an active check.
 async function prepareRetry(argv){
  if(!argv||waiting.has(JSON.stringify(argv))||!policy.readOnly.some(c=>JSON.stringify(c)===JSON.stringify(argv)))return
  await leaveRoom(argv)
  let slot
  try{slot=reserveOne(process.cwd(),argv)}catch{return}
  if(slot)waiting.set(JSON.stringify(argv),slot)
 }
 return {fill,take,close,prepareSuite,align,leaveRoom,prepareRetry}
}
