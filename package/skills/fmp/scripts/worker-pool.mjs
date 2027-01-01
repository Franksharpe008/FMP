// Frank Sharpe · FMP · MIT
// Explicitly selected, trusted local worker adapter. Never interpret a plan or response as code.
import {execFile} from 'node:child_process'
import {isAbsolute,join} from 'node:path'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {advise} from './advisor.mjs'
import {development} from './development.mjs'
import {git,need,stamp,snapshot,workspace} from './dev-workspace.mjs'
const invoke=(cmd,input,cwd)=>new Promise(resolve=>{
 const child=execFile(cmd[0],cmd.slice(1),{encoding:'utf8',cwd,shell:false,timeout:30000,killSignal:'SIGKILL',maxBuffer:131072,
   env:{PATH:process.env.PATH,HOME:cwd,TMPDIR:cwd,LANG:'en_US.UTF-8',FMP_ROLE:'worker'}},(error,text)=>{
  if(error)return resolve(null)
  try{
   const v=JSON.parse(text)
   if(v?.token===input.token&&Object.keys(v).sort().join(',')==='note,status,token'&&typeof v.status==='string'&&typeof v.note==='string')return resolve(v)
  }catch{}
  resolve({})
 })
 child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify(input))
})
export async function gather(args,req,cwd=process.cwd()){
 const root=workspace(cwd),cmd=args.slice(2)
 need(args[1]==='--'&&cmd.length&&isAbsolute(cmd[0]),'Supply an explicit trusted absolute worker executable after --')
 const board=development(['board'],{},root)
 need(board.phase==='build'&&Number.isSafeInteger(req?.revision)&&req.revision===board.revision,'Refresh the current team revision')
 const ids=req.ids
 need(Array.isArray(ids)&&ids.length>0&&ids.length<=8&&new Set(ids).size===ids.length,'Request one to eight separate assigned tasks')
 const current=()=>stamp([git(root,'rev-parse','HEAD'),snapshot(root)])
 const tree=current()
 const packets=ids.map(id=>{
  const entry=board.active.find(t=>t.id===id&&t.state==='claimed')
  need(entry,'Collect proposals only for assigned, unstarted tasks')
  const packet=development(['packet',id],{},root)
  need(packet.revision===board.revision,'Team assignment changed')
  return {protocol:'fmp/worker/1',packet,token:stamp([tree,packet,entry.token]),permission:false}
 })
 const folder=mkdtempSync(join(tmpdir(),'fmp-proposals-'))
 try{
  const replies=await Promise.all(packets.map(async (input,i)=>{
   const dir=join(folder,String(i));mkdirSync(dir,{mode:0o700})
   return invoke(cmd,input,dir)
  }))
  need(current()===tree&&development(['board'],{},root).revision===board.revision,'Changed work or assignments. Discard proposals.')
  const facts=replies.map(r=>r&&{status:r.status?.toWellFormed(),size:r.note?.trim()?r.note.length:0})
  const {state,results}=advise(122,JSON.stringify({ids:packets.map(p=>p.packet.task.id),facts}))
  for(const [i,row] of results.entries())if(row.ok)row.note=replies[i].note
  return {state,revision:board.revision,tree,results,permission:false}
 }finally{rmSync(folder,{recursive:true,force:true})}
}
