// Frank Sharpe · FMP · MIT. Read-only except for explicit worktree creation and private journals.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {randomUUID} from 'node:crypto'
import {spawnSync,execFile} from 'node:child_process'
import {createRequire} from 'node:module'
import {digest} from './engine.mjs'

export function need(ok,msg){if(!ok)throw Error(msg)}
export function id(x){need(typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(x),'Expected a short ID');return x}
export function rel(x){
 need(typeof x==='string' && x.length<240 && x.split('/').every(s=>s&&s!=='.'&&s!=='..'&&s.toLowerCase()!=='.git'&&!/[\x00-\x1f\\:]/.test(s)),'Expected a safe relative path')
 return x
}
// Only load a library explicitly built beside this trusted install. Neither the
// current worktree nor session messages are searched for a native module.
let reader=null, nativePaths=false, gitCommand
const localRequire=createRequire(import.meta.url)
const binary=new URL('./repository.node',import.meta.url)
export function sessionOperation(run,paths=false){
 if(!fs.existsSync(binary)||process.env.FMP_FORCE_GIT_CLI==='1')return run()
 const previous=reader,oldPaths=nativePaths
 try{
  const info=fs.lstatSync(binary)
  need(info.isFile()&&!(info.mode&0o022)&&(!process.getuid||[0,process.getuid()].includes(info.uid)),'Unsafe local Git reader')
  reader=localRequire('./repository.node')
  nativePaths=paths
  return run()
 }finally{reader=previous;nativePaths=oldPaths}
}
// A candidate may accelerate routine work only after matching Git. A changed
// inventory triggers a new comparison. No result caches bytes or work approval.
let observed=null, disabled=false
export function compareInventory(native,canonical){
 const sorted=names=>[...names].sort()
 return JSON.stringify(sorted(native))===JSON.stringify(sorted(canonical))
}
function decline(){
 disabled=true
 observed=null
 throw Error('Repository readers disagree. The fast path is suspended. Recheck with Git.')
}
export function git(root,...args){
 if(reader&&nativePaths&&!disabled){
  const sig=args.join(' ')
  let v=null
  if(sig==='rev-parse --show-toplevel')v=reader(root,'root')
  if(sig==='branch --show-current')v=reader(root,'branch')
  
  if(args.length===4&&args[0]==='merge-base'&&args[1]==='--is-ancestor'&&args[3]==='HEAD'){
   if(reader(root,'ancestor',args[2])===args[2])return ''
  }
  if(sig==='ls-files -z --cached --others --exclude-standard'){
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
  if(v!==null)return v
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
  if(r.status===0 && path.isAbsolute(tool) && path.basename(tool)==='git' &&
    (tool.startsWith('/Library/Developer/')||tool.startsWith('/Applications/Xcode.app/')) &&
    fs.realpathSync(tool)===tool && fs.statSync(tool).uid===0)gitCommand=tool
 }catch{}
 return gitCommand
}
let samples=null
function gitOptions(root,args){
 const env={...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}
 for(const k of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_COMMON_DIR'])delete env[k]
 return [['-c','core.fsmonitor=false','-c','core.hooksPath='+os.devNull,'-C',root,...args],{env,encoding:'utf8',timeout:20000,maxBuffer:8388608}]
}
function official(root,...args){
 const key=samples&&JSON.stringify([root,...args])
 if(key&&samples.has(key)){
  const value=samples.get(key)
  samples.delete(key)
  return value
 }
 const r=spawnSync(executable(),...gitOptions(root,args))
 need(!r.error&&r.status===0,'Git operation failed. Use a trusted repository with a commit and a unique worktree name.')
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
function privateDir(dir,write){
 if(write&&!fs.existsSync(dir))fs.mkdirSync(dir,{recursive:true,mode:0o700})
 if(!fs.existsSync(dir))return false
 const st=fs.lstatSync(dir)
 need(st.isDirectory()&&!st.isSymbolicLink()&&(!process.getuid||st.uid===process.getuid()&&!(st.mode&0o077)),'Use an owner-only FMP home')
 return true
}
export function journal(root,write=false){
 const raw=process.env.FMP_HOME||path.join(os.homedir(),'.fmp')
 need(path.isAbsolute(raw),'Use an absolute FMP home')
 const home=path.resolve(raw)
 const dir=path.join(home,'development-v1')
 if(!write&&!fs.existsSync(dir))return null
 need(home!==root&&!home.startsWith(root+path.sep),'Keep the private FMP home outside the worktree')
 if(!privateDir(home,write)||!privateDir(dir,write))return null
 const namespace=[fs.realpathSync(root),process.env.FMP_PERSON||'local',process.env.FMP_PROJECT||'']
 return path.join(dir,digest(JSON.stringify(namespace))+'.json')
}
// Keep the exact bytes read for one local transaction. A concurrent writer
// cannot be hidden by changing a record without advancing its revision.
const originalBytes=new WeakMap()
function readBytes(file){
 if(!file)return null
 let st
 try{st=fs.lstatSync(file)}catch(e){if(e.code==='ENOENT')return null;throw e}
 need(st.isFile()&&st.nlink===1&&st.size<=4194304&&(!process.getuid||st.uid===process.getuid()&&!(st.mode&0o077)),'Unsafe development record')
 return fs.readFileSync(file)
}
export function load(file){
 const raw=readBytes(file)
 if(raw===null)return null
 const s=JSON.parse(raw.toString('utf8'))
 if(process.env.FMP_OVERLAP_CHECKS==='1')originalBytes.set(s,raw)
 need(s.schema===1&&Number.isSafeInteger(s.revision)&&Array.isArray(s.tasks),'Bad development record')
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
  if(prior)need(unchangedRecord(file,revision,s),'Stale workflow revision. Refresh status.')
  else need((load(file)?.revision??0)===revision,'Stale workflow revision. Refresh status.')
  s.revision=revision+1;s.updated=new Date().toISOString()
  const data=JSON.stringify(s)
  need(Buffer.byteLength(data)<=4194304,'Workflow record limit reached')
  fs.writeFileSync(tmp,data,{flag:'wx',mode:0o600})
  fs.renameSync(tmp,file)
  if(prior)originalBytes.set(s,Buffer.from(data))
 }finally{fs.rmSync(tmp,{force:true});fs.rmdirSync(lock)}
}
// One fresh repository handle ties the branch and ancestry to the same Git reference.
// Failure to prove either falls through to the ordinary checks.
export function lineage(root,base){
 return reader&&nativePaths&&!disabled&&process.env.FMP_OVERLAP_CHECKS==='1'?reader(root,'lineage',base):null
}
export function checkLiveHead(root,expected){
 const current=reader&&nativePaths&&!disabled?reader(root,'oid'):null
 need((current??official(root,'rev-parse','HEAD'))===expected,'Changed head')
}
// When a canonical group snapshot covers every root file, we can check its
// complete contents directly. New names, ignored extras, paths, and unsupported
// entries always go back to the full inventory. No previous digest is reused.
export function matchesTree(root,rows,tree){
 if(reader&&nativePaths&&!disabled&&process.platform==='darwin'&&process.env.FMP_FAST_GROUPS==='1'){
  const names=Object.keys(rows)
  if(names.length<=512&&names.every(name=>!name.includes('/')&&/^[A-Za-z0-9_. -]+$/.test(name))){
   const listed=fs.readdirSync(root).filter(k=>k!=='.git')
   if(listed.length===names.length&&listed.every(k=>Object.hasOwn(rows,k))){
    need(fs.realpathSync.native(root)===root,'Unexpected worktree path')
    const values=reader(root,process.env.FMP_STREAM_CHECKS==='1'?'split':'flat',names)
    if(values&&values.length===names.length)return names.every((name,i)=>rows[name]===values[i])
   }
  }
 }
 return stamp(snapshot(root))===tree
}
export function snapshot(root){
 const entries=git(root,'ls-files','-z','--cached','--others','--exclude-standard').split('\0').filter(Boolean)
 need(entries.length<=20000,'Large repository. Scope to a smaller worktree.')
 const rows=Object.create(null), directories=new Set()
 entries.sort()
 if(reader&&(nativePaths||process.env.FMP_FAST_GROUPS==='1')&&!disabled&&process.platform==='darwin'&&process.env.FMP_OVERLAP_CHECKS==='1'&&entries.every(f=>!f.includes('/'))){
  entries.forEach(rel)
  need(fs.realpathSync.native(root)===root,'Unexpected worktree path')
  const values=reader(root,process.env.FMP_STREAM_CHECKS==='1'?'split':'flat',entries)
  if(values&&values.length===entries.length){
   for(let i=0;i<entries.length;i++)rows[entries[i]]=values[i]
   return rows
  }
 }
 let bytes=0
 for(const file of entries){
  rel(file)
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
  need(st.isFile()&&!st.isSymbolicLink()&&st.size<=32*1024*1024,'Use regular files under 32 MiB. Symlinks and submodules require manual review.')
  bytes+=st.size;need(bytes<=256*1024*1024,'Large working set. Scope to a smaller worktree.')
  rows[file]=digest(fs.readFileSync(p))+':'+(st.mode&0o111)
 }
 for(const dir of directories)need(fs.realpathSync.native(dir)===dir,'Worktree path changed')
 return rows
}
export const stamp=rows=>digest(JSON.stringify(rows))
export const subset=(rows,files)=>stamp(files.map(file=>[file,rows[file]??null]))
export function trial(root,argv){
 need(Array.isArray(argv)&&argv.length>0&&argv.every(s=>typeof s==='string'&&s.length<=2048),'Provide an explicit test command after --')
 const before=snapshot(root),start=performance.now()
 const r=spawnSync(argv[0],argv.slice(1),{cwd:root,stdio:['ignore','pipe','pipe'],encoding:'utf8',shell:false,maxBuffer:4194304,timeout:90000,killSignal:'SIGKILL'})
 const ms=performance.now()-start
 need(!r.error&&!r.signal&&Number.isInteger(r.status),'Test unavailable, interrupted or timed out')
 const log=r.stdout+'\n'+r.stderr
 need(stamp(snapshot(root))===stamp(before),'Test changed workspace files. Review changes before rerunning.')
 return {before,log,proof:{command:stamp(argv),snapshot:stamp(before),exit:r.status,output:digest(log),elapsedMs:Math.round(ms),at:new Date().toISOString()}}
}

// Overlap independent, read-only Git CLI requests within one controller turn.
// Consume a result once, only with the exact same root and argument vector.
// Read every worktree byte at the point of use. A concurrent status observation
// is used only in that command. A fresh head/branch check also guards delivery. The journal is read
// again by development() and updated under its existing revision lock.
export async function overlapReview(action,run,reportOnly=false){
 if(!['branch-packet','branch-review','finish','handoff','verify-handoff','approve','run','design'].includes(action)
   ||process.env.FMP_FORCE_GIT_CLI==='1'||!fs.existsSync(binary))return run()
 const root=fs.realpathSync(process.cwd())
 const state=load(journal(root)),team=state?.team
 if(!team&&action!=='design')return run()
 // A quick negative check can only veto. No positive observation here
 // is reusable for delivery. All approvals still require the complete
 // independent Git review, current evidence and Blood decisions below.
 if(action==='verify-handoff'&&process.env.FMP_STREAM_CHECKS==='1'&&
    process.env.FMP_FAST_GROUPS==='1'&&state.final&&team.testedHead){
  sessionOperation(()=>{
   checkLiveHead(root,team.testedHead)
   const branch=lineage(root,team.base)
   if(branch!==null)need(branch===team.branch,'Active branch changed')
   need(stamp(snapshot(root))===state.final.snapshot,'Stale delivery files')
  },true)
 }
 // A post-commit report already has a resolved root and an asserted branch.
 // Prefetch only the Git commands branchPacket actually consumes.
 const reporting=reportOnly&&action==='branch-packet'&&process.env.FMP_FAST_GROUPS==='1'
 const queries=reporting?[]:[['rev-parse','--show-toplevel'],['branch','--show-current']]
 const oid=v=>/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(v)
 if(action!=='design'&&team&&oid(team.base)){
  if(!reporting)queries.push(['merge-base','--is-ancestor',team.base,'HEAD'])
  if(oid(team.testedHead)&&state.final){
   queries.push(['diff','--no-ext-diff','--no-textconv','--no-color','--unified=5',team.base,team.testedHead,'--'],
                ['diff','--stat','--no-textconv','--no-ext-diff',team.base,team.testedHead,'--'])
  }
 }
 // Begin each review, including delivery, with a fresh Git inventory.
 // A later inventory request in this same turn still executes normally.
 if(['run','approve','branch-packet','branch-review','finish','handoff','verify-handoff'].includes(action)){
  queries.push(['ls-files','-z','--cached','--others','--exclude-standard'])
 }
 if(process.env.FMP_OVERLAP_CHECKS==='1'&&action!=='approve'){
  queries.push(['status','--porcelain=v2','--branch','--no-ahead-behind','--untracked-files=all','-z'])
 }
 const program=sessionOperation(executable)
 const responses=new Map()
 await Promise.all(queries.map(args=>new Promise((resolve,reject)=>{
  const [cmd,opts]=gitOptions(root,args)
  const p=execFile(program,cmd,opts,(err,data)=>{
   if(err)return reject(Error('Git could not verify the current project'))
   responses.set(JSON.stringify([root,...args]),data.replace(/\n$/,''))
   resolve()
  })
  p.stdin?.end()
 })))
 // Run synchronously. Never expose prefetch state across requests or await.
 const previous=samples
 try{samples=responses;return run()}finally{samples=previous}
}

// Start two independent Git reads for each end of a group. Like review reads
// these never cross a request boundary. Still hash every file on every probe.
export async function groupBoundary(root,run){
 if(process.env.FMP_PRESTART_NODE!=='1'||process.env.FMP_FORCE_GIT_CLI==='1'||!fs.existsSync(binary))return run()
 const program=sessionOperation(executable),responses=new Map()
 await Promise.all([['rev-parse','HEAD'],['ls-files','-z','--cached','--others','--exclude-standard']].map(args=>new Promise((resolve,reject)=>{
  const [cmd,opts]=gitOptions(root,args)
  const child=execFile(program,cmd,opts,(err,data)=>{
   if(err)return reject(Error('Group boundary could not be verified'))
   responses.set(JSON.stringify([root,...args]),data.replace(/\n$/,''))
   resolve()
  })
  child.stdin?.end()
 })))
 const previous=samples
 try{samples=responses;return run()}finally{samples=previous}
}
