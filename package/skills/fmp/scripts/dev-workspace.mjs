// Frank Sharpe · FMP · MIT. Read-only except for explicit worktree creation and private journals.
import fs from 'node:fs'
import core from './core.cjs'
import path from 'node:path'
import os from 'node:os'
import {randomUUID} from 'node:crypto'
import {spawnSync,execFile} from 'node:child_process'
import {createRequire} from 'node:module'
import {isDeepStrictEqual} from 'node:util'
import {digest} from './engine.mjs'
import {advise,need} from './advisor.mjs'

export {need}
export const keys=x=>Object.keys(x||{}).sort().join(' ')
export const exact=(x,names)=>x&&typeof x==='object'&&!Array.isArray(x)&&keys(x)===names
export function worktree(action,input,capacity=16384,failure='Check the repository observations'){
 const decision=advise(action,JSON.stringify(input),capacity)
 need(!decision.error&&decision.permission===false,decision.error||failure)
 return decision
}
export function verifiedSources(packet,prior){
 return worktree(498,{task:packet.task,format:packet.format,count:packet.items?.length,matched:isDeepStrictEqual(packet,prior)})
}
function key(x,path){
 worktree(370,{path,value:typeof x==='string'&&x.length<240?x:''})
 return x
}
export const id=x=>key(x,false)
export const rel=x=>key(x,true)
// Only load a library explicitly built beside this trusted install. Neither the
// current worktree nor session messages are searched for a native module.
export const fastGroups=()=>process.env.FMP_FAST_GROUPS==='1'
const overlapEnabled=()=>process.env.FMP_OVERLAP_CHECKS==='1'
export const readerFlags=()=>({fast:fastGroups(),overlap:overlapEnabled(),stream:process.env.FMP_STREAM_CHECKS==='1'})
export const groupControls=(phase,pool)=>worktree(253,{phase,pool:!!pool,fast:fastGroups(),overlap:overlapEnabled()})
let reader=null, nativePaths=false, gitCommand
const localRequire=createRequire(import.meta.url)
const binary=new URL('./repository.node',import.meta.url)
export function sessionOperation(run,paths=false){
 if(!useReader())return run()
 const previous=reader,oldPaths=nativePaths
 try{
  checkPrivate(fs.lstatSync(binary),'reader')
  reader=localRequire('./repository.node')
  nativePaths=paths
  return run()
 }finally{reader=previous;nativePaths=oldPaths}
}
// A candidate may accelerate routine work only after matching Git. A changed
// inventory triggers a new comparison. No result caches bytes or work approval.
let observed=null, disabled=false
export function compareInventory(paths,canonical){
 if(paths.length!==canonical.length)return false
 // Intern exact spellings once. A pair of full listings can exceed
 // the bridge limit, even when each one is within the Git read budget.
 const ids=new Map()
 paths.forEach((name,i)=>ids.set(name,i))
 const key=name=>typeof name==='string'?(ids.get(name)??paths.length):null
 return worktree(440,{left:paths.map(key),right:canonical.map(key)}).same
}
function decline(){
 disabled=true
 observed=null
 throw Error('Repository readers disagree. The fast path is suspended. Recheck with Git.')
}
function options(args){
 return reader&&!disabled?{args,paths:nativePaths,mac:process.platform==='darwin',...readerFlags()}:null
}
function route(args){
 const request=options(args)
 return request?worktree(134,request):{}
}
export function git(root,...args){
 const {read}=route(args)
 if(read==='root'||read==='branch'){
  const value=reader(root,read)
  if(value!==null)return value
 }
 if(read==='ancestor'&&reader(root,'ancestor',args[2])===args[2])return ''
 if(read==='paths'){
  const entries=reader(root,'paths')
  if(entries!==null){
   const identity=stamp([root,entries])
   if(observed!==identity){
    const pending=samples
    let answer
    try{samples=null;answer=official(root,...args)}finally{samples=pending}
    const canonical=answer.split('\0').filter(Boolean)
    if(!compareInventory(entries,canonical))decline()
    observed=identity
   }
   return entries.join('\0')
  }
 }
 return official(root,...args)
}
// On macOS the system Git launcher looks up the developer tool each time.
// Resolve the same tool once per trusted controller. Never override a custom Git.
function executable(){
 if(!reader||process.platform!=='darwin'||process.env.FMP_FORCE_GIT_CLI==='1')return 'git'
 if(gitCommand)return gitCommand
 gitCommand='git'
 try{
  const first=(process.env.PATH??'').split(path.delimiter).map(d=>path.resolve(d,'git')).find(f=>fs.existsSync(f))
  if(first!=='/usr/bin/git')return gitCommand
  const r=spawnSync('/usr/bin/xcrun',['--find','git'],{encoding:'utf8',timeout:5000})
  const tool=r.stdout?.trim()
  if(worktree(491,{success:r.status===0,tool}).inspect&&fs.realpathSync(tool)===tool && fs.statSync(tool).uid===0)gitCommand=tool
 }catch{}
 return gitCommand
}
let samples=null
function gitOptions(root,{set,drop,flags,options,failure}){
 const env={...process.env,...set}
 for(const key of drop)delete env[key]
 return [[...flags,root],{env,...options},failure]
}
function official(root,...args){
 const key=samples&&JSON.stringify([root,...args])
 if(key&&samples.has(key)){
  const value=samples.get(key)
  samples.delete(key)
  return value
 }
 const program=executable(),[cmd,opts,failure]=gitOptions(root,worktree(490,{scope:'git',device:os.devNull}))
 const r=spawnSync(program,[...cmd,...args],opts)
 need(!r.error&&r.status===0,failure)
 return r.stdout.replace(/\n$/,'')
}
export function workspace(cwd){
 const root=fs.realpathSync(git(cwd,'rev-parse','--show-toplevel'))
 need(root===fs.realpathSync(cwd),'Run from the Git worktree root')
 return root
}
export function isolate(root,name){
 id(name)
 const dest=path.join(path.dirname(root),path.basename(root)+'-fmp-'+name)
 need(!fs.existsSync(dest),'Worktree path exists')
 const base=git(root,'rev-parse','HEAD')
 git(root,'worktree','add','-b','fmp/'+name,dest,base)
 return {path:dest,base,branch:'fmp/'+name,sourceChangesIncluded:false}
}
function checkPrivate(st,kind){
 const user=process.getuid?.()
 const observed={kind,regular:st.isFile(),directory:st.isDirectory()&&!st.isSymbolicLink(),single:st.nlink===1,
   size:st.size,mode:st.mode,account:user!==undefined,owner:st.uid===user,root:st.uid===0}
 need(worktree(130,observed).next==='inspect','Unverified private entry')
}
export function privateDir(p,write,development=false){
 if(write&&!fs.existsSync(p))fs.mkdirSync(p,{recursive:true,mode:0o700})
 if(!fs.existsSync(p))return false
 checkPrivate(fs.lstatSync(p),development?'workspace':'home')
 return true
}
export function privateBytes(file,development=false){
 let st
 try{st=fs.lstatSync(file)}catch(e){if(e.code==='ENOENT')return null;throw e}
 checkPrivate(st,development?'journal':'memory')
 return fs.readFileSync(file)
}
const readBytes=file=>file?privateBytes(file,true):null
export function journal(root,write=false){
 const raw=process.env.FMP_HOME||path.join(os.homedir(),'.fmp')
 need(path.isAbsolute(raw),'Use an absolute FMP home')
 const home=path.resolve(raw)
 const dir=path.join(home,'development-v1')
 if(!write&&!fs.existsSync(dir))return null
 // Check before creating anything. A missing home may be below a link
 // into the worktree even when its written path appears to be outside it.
 let parent=dir
 while(!fs.existsSync(parent)&&path.dirname(parent)!==parent)parent=path.dirname(parent)
 for(const p of [home,fs.realpathSync.native(parent)]){
  const rel=path.relative(root,p)
  need(path.isAbsolute(rel)||rel.split(path.sep)[0]==='..','Keep the private FMP home outside the worktree')
 }
 if(!privateDir(home,write,true)||!privateDir(dir,write,true))return null
 const namespace=[fs.realpathSync(root),process.env.FMP_PERSON||'local',process.env.FMP_PROJECT||'']
 return path.join(dir,stamp(namespace)+'.json')
}
// Keep the exact bytes read for one local transaction. A concurrent writer
// cannot be hidden by changing a record without advancing its revision.
const originalBytes=new WeakMap()
const rev=n=>Number.isSafeInteger(n)?n:null
export function load(file,pin=false){
 const raw=readBytes(file)
 if(raw===null)return null
 const s=JSON.parse(raw.toString('utf8'))
 if(pin===true||overlapEnabled())originalBytes.set(s,raw)
 worktree(251,{op:'load',schema:s.schema===1,revision:rev(s.revision),tasks:Array.isArray(s.tasks)})
 return s
}
export function unchangedRecord(file,revision,s){
 const prior=originalBytes.get(s)
 return prior?s.revision===revision&&prior.equals(readBytes(file)??Buffer.alloc(0)):load(file)?.revision===revision
}
export function commit(file,revision,s){
 const lock=file+'.lock',tmp=file+'.'+randomUUID()
 try{fs.mkdirSync(lock,{mode:0o700})}catch{throw Error('Concurrent update. Recheck status.')}
 try{
  const prior=originalBytes.get(s)
  worktree(251,prior?{op:'commit',exact:unchangedRecord(file,revision,s)}:
   {op:'commit',revision:rev(revision),current:load(file)?.revision??0})
  s.revision=revision+1;s.updated=new Date().toISOString()
  const data=JSON.stringify(s)
  worktree(251,{op:'write',bytes:Buffer.byteLength(data)})
  fs.writeFileSync(tmp,data,{flag:'wx',mode:0o600})
  fs.renameSync(tmp,file)
  if(prior)originalBytes.set(s,Buffer.from(data))
 }finally{fs.rmSync(tmp,{force:true});fs.rmdirSync(lock)}
}
// One fresh repository handle ties the branch and ancestry to the same Git reference.
// Failure to prove either falls through to the ordinary checks.
export function lineage(root,base){
 return route().lineage?reader(root,'lineage',base):null
}
export function checkLiveHead(root,expected){
 const current=route().head?reader(root,'oid'):null
 need((current??official(root,'rev-parse','HEAD'))===expected,'Changed head')
}
function readFlat(root,names,quick=false){
 const flags=options()
 if(quick&&(!flags||names.length>512))return null
 const {mode}=worktree(441,{names,options:flags,quick})
 if(!mode)return null
 if(quick&&!compareInventory(names,fs.readdirSync(root).filter(k=>k!=='.git')))return null
 need(fs.realpathSync.native(root)===root,'Unexpected worktree path')
 const values=reader(root,mode,names)
 return values?.length===names.length?values:null
}
// A missing or ineligible result always goes back to the full inventory.
export function matchesTree(root,rows,tree){
 const names=Object.keys(rows),values=readFlat(root,names,true)
 return values?names.every((name,i)=>rows[name]===values[i]):stamp(snapshot(root))===tree
}
export function snapshot(root){
 const entries=git(root,'ls-files','-z','--cached','--others','--exclude-standard').split('\0').filter(Boolean).sort()
 const rows=Object.create(null),values=readFlat(root,entries)
 if(values){
  for(let i=0;i<entries.length;i++)rows[entries[i]]=values[i]
  return rows
 }
 const directories=new Set()
 let bytes=0
 for(const file of entries){
  const p=path.join(root,file)
  let st
  try{
   const parent=path.dirname(p)
   if(!directories.has(parent)){
    need(fs.realpathSync.native(parent)===parent,'Unexpected link in worktree path')
    directories.add(parent)
   }
   st=fs.lstatSync(p)
  }catch(e){if(e.code==='ENOENT')continue;throw e}
  const mode=core.snapshot_mode(st.mode,st.size,bytes)
  need(mode!==-1,'Use regular files under 32 MiB. Symlinks and submodules require manual review.')
  need(mode>=0,'Large working set. Scope to a smaller worktree.')
  bytes+=st.size
  rows[file]=digest(fs.readFileSync(p))+':'+mode
 }
 for(const dir of directories)need(fs.realpathSync.native(dir)===dir,'Worktree path changed')
 return rows
}
export const stamp=rows=>digest(JSON.stringify(rows))
export const subset=(rows,files)=>stamp(files.map(file=>[file,rows[file]??null]))
export const validCommand=(v,session=true)=>Array.isArray(v)&&!!core.check_argv(+session,v.length)&&
 v.every(s=>typeof s==='string'&&core.check_argument(+session,s.length,+s.includes('\0')))
export const testOptions=cwd=>({cwd,...worktree(492,{}).options})
export function observation(start,{stdout,stderr,error,signal,status},child=false,reserved=false){
 const elapsedMs=Math.round(performance.now()-start)
 const {exit}=worktree(reserved?369:252,{child,failed:!!error,interrupted:!!(signal||error?.signal||error?.killed),code:Number.isInteger(status)?status:null})
 return {exit,log:stdout+'\n'+stderr,elapsedMs}
}
export function receipt(argv,tree,{exit,log,elapsedMs,launcher},group=false,observed){
 const {proof}=worktree(493,{observed,request:{command:stamp(argv),tree,exit,output:digest(log),elapsedMs,launcher,group,at:new Date().toISOString()}})
 return {log,proof}
}
export function trial(root,argv){
 const {options}=worktree(492,{explicit:validCommand(argv,false)})
 const before=snapshot(root),start=performance.now()
 const result=observation(start,spawnSync(argv[0],argv.slice(1),{cwd:root,...options,stdio:['ignore','pipe','pipe']}))
 const tree=stamp(before)
 return {before,...receipt(argv,tree,result,false,stamp(snapshot(root)))}
}
// Blood plans read-only observations for a single controller turn. Use
// each result once with the exact root and arguments. Never keep a sample
// across another request or await, even if an observation fails.
const readPlan=read=>worktree(570,{read,device:os.devNull})
async function observe(root,{queries,launch},run){
 const program=sessionOperation(executable),responses=new Map()
 const [cmd,opts,error]=gitOptions(root,launch)
 await Promise.all(queries.map(args=>new Promise((resolve,reject)=>{
  const child=execFile(program,[...cmd,...args],opts,(err,data)=>{
   if(err)return reject(Error(error))
   responses.set(JSON.stringify([root,...args]),data.replace(/\n$/,''))
   resolve()
  })
  child.stdin?.end()
 })))
 const previous=samples
 try{samples=responses;return run()}finally{samples=previous}
}
const useReader=()=>process.env.FMP_FORCE_GIT_CLI!=='1'&&fs.existsSync(binary)
export async function overlapReview(action,run,reportOnly=false){
 if(!useReader()||typeof action!=='string'||!worktree(77,{action,team:true}).queries.length)return run()
 const root=fs.realpathSync(process.cwd())
 const state=load(journal(root)),team=state?.team
 const plan=readPlan({action,team:!!team,base:team?.base,head:team?.testedHead,finalRun:!!state?.final,
  ...readerFlags(),report:reportOnly})
 if(!plan.queries.length)return run()
 // A negative observation can stop a delivery. Positive evidence must
 // still pass the independent Git review and live byte-for-byte check.
 if(plan.vetoCheck)sessionOperation(()=>{
  checkLiveHead(root,team.testedHead)
  const branch=lineage(root,team.base)
  if(branch!==null)need(branch===team.branch,'Active branch changed')
  need(stamp(snapshot(root))===state.final.snapshot,'Stale delivery files')
 },true)
 return observe(root,plan,run)
}
export async function groupBoundary(root,run){
 if(process.env.FMP_PRESTART_NODE!=='1'||!useReader())return run()
 return observe(root,readPlan({action:'',boundary:true}),run)
}
