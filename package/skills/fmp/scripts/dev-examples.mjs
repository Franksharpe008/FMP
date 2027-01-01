// Frank Sharpe · MIT. Select only host-approved public examples.
// No imports from a project, generated tests, model calls or approval state.
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
import {need,worktree,stamp} from './dev-workspace.mjs'
import {digest} from './engine.mjs'
const parser=fileURLToPath(new URL('./extract-examples.py',import.meta.url))
const read=(root,file)=>{
 const name=path.join(root,file)
 need(fs.realpathSync.native(name)===name,'Use a direct path to a regular test file')
 const fd=fs.openSync(name,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK)
 try{
  const st=fs.fstatSync(fd)
  need(st.isFile()&&st.nlink===1&&st.size>0&&st.size<=524288,'Use a regular example file under 512 KiB')
  const raw=Buffer.alloc(st.size)
  let pos=0
  while(pos<raw.length){
   const amount=fs.readSync(fd,raw,pos,raw.length-pos,null)
   need(amount>0,'Example changed during reading')
   pos+=amount
  }
  const after=fs.lstatSync(name)
  need(after.dev===st.dev&&after.ino===st.ino&&after.size===st.size&&after.ctimeMs===st.ctimeMs,'Example changed during reading')
  return raw
 }finally{fs.closeSync(fd)}
}
export function examples(request,verify=false){
 const root=fs.realpathSync.native(process.cwd())
 const keys=verify?'allow prior task':'allow task'
 need(request&&Object.keys(request).sort().join(' ')===keys,'Provide a task and an explicit allowlist of public examples')
 const {allow,task}=request
 const {names}=worktree(115,{task,allow},32768)
 const files=new Map()
 let total=0
 for(const {file,error} of names){
  need(!error,error)
  if(!files.has(file)){
   const raw=read(root,file)
   total+=raw.length
   need(total<=1048576,'Example selection exceeds 1 MiB')
   files.set(file,{key:digest(raw),source:new TextDecoder('utf-8',{fatal:true}).decode(raw)})
  }
 }
 const out=spawnSync('python3',['-I','-B',parser],{input:JSON.stringify({files:Object.fromEntries(files),names}),encoding:'utf8',timeout:5000,maxBuffer:262144})
 need(!out.error&&out.status===0,'A selected function is missing, ambiguous, invalid or too large. Use Python 3.10 or later.')
 const texts=JSON.parse(out.stdout)
 const items=allow.map((selector,i)=>({selector,source:files.get(names[i].file).key,example:texts[i]}))
 for(const [file,value]of files)need(digest(read(root,file))===value.key,'Test file changed while preparing examples')
 const packet={format:'fmp/examples/1',task,scope:stamp(root),items,permission:false}
 if(!verify)return packet
 need(isDeepStrictEqual(request.prior,packet),'Stale or changed examples. Check the current task and source files.')
 return {matched:true,task,count:items.length,permission:false}
}
