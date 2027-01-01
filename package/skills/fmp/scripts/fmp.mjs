#!/usr/bin/env node
// First Motion Protocol · Frank Sharpe · MIT
import fs from 'node:fs'
import {advise} from './advisor.mjs'
import {recall} from './intent.mjs'
import {loadLibrary,toolText,guard} from './library.mjs'
import {inspect,direction} from './nav.mjs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {assess,brief,digest,profile,select,validate} from './engine.mjs'
const [command,arg,arg2]=process.argv.slice(2)
const print=x=>process.stdout.write(JSON.stringify(x,null,2)+'\n')
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const here=fileURLToPath(import.meta.url)
function front(action,data,capacity=16384){
  const reply=advise(action,JSON.stringify(data),capacity)
  if(reply?.error)throw Error(reply.error)
  return reply
}
function readJSON(p) {
  need(fs.statSync(p).size<=2097152,'File exceeds 2 MiB')
  return JSON.parse(fs.readFileSync(p,'utf8'))
}
function projectRoot(dir) {
  let d=fs.realpathSync(dir)
  const initial=d
  while(true) {
    if(fs.existsSync(path.join(d,'.git')))return d
    const parent=path.dirname(d)
    if(parent===d)return initial
    d=parent
  }
}
function location(dir) {
  const parent=process.env.FMP_HOME||path.join(os.homedir(),'.fmp')
  need(path.isAbsolute(parent),'FMP_HOME must be absolute')
  const person=process.env.FMP_PERSON||'local',project=process.env.FMP_PROJECT
  const namespace=person==='local'&&!project?projectRoot(dir):JSON.stringify([person,project||projectRoot(dir)])
  return path.join(parent,digest(namespace))
}
function history(home) {
  const file=path.join(home,'history.json')
  if(!fs.existsSync(file))return []
  const items=readJSON(file)
  need(Array.isArray(items) && items.length<=512,'Invalid history')
  items.forEach(x=>{validate(x);need(x.eligible===true,'Unapproved record')})
  return items
}
function versions(items,action,options={}){
  const entries=items.map(({profile,id,retired,approval})=>({profile,id,retired:!!retired,approval:typeof approval==='string'?approval:''}))
  return front(91,{entries,action,...options})
}
const active=items=>versions(items,'list').indices.map(i=>items[i])
function update(home,change) {
  fs.mkdirSync(home,{recursive:true,mode:0o700})
  const lock=path.join(home,'writing')
  fs.mkdirSync(lock,{mode:0o700})
  const staging=path.join(lock,'new')
  try {
    const items=history(home)
    const next=change(items)
    need(items.length<512,'Local history full. Review and archive before adding more.')
    fs.writeFileSync(staging,JSON.stringify([next,...items]),{mode:0o600,flag:'wx'})
    fs.renameSync(staging,path.join(home,'history.json'))
    print(next)
  } finally {fs.rmSync(staging,{force:true});fs.rmdirSync(lock)}
}
const quote=s=>"'"+s.replaceAll("'","'\\''")+"'"
function setup(host,remove=false) {
  const cmd=quote(process.execPath)+' '+quote(here)+' hook'
  const {user,folder,filename,desired,activation,undo}=front(92,{kind:'setup',action:command,host,scope:arg2,
    command:cmd,windows:process.platform==='win32'},131072)
  if(command==='config')return print(desired)
  const dir=user?process.env.CODEX_HOME||path.join(os.homedir(),folder):path.join(process.cwd(),folder)
  const file=path.join(dir,filename)
  if (remove) {
    need(fs.existsSync(file) && !fs.lstatSync(dir).isSymbolicLink() && !fs.lstatSync(file).isSymbolicLink(),'No local FMP file')
    const cfg=readJSON(file)
    need(JSON.stringify(cfg)===JSON.stringify(desired),'Settings differ. Remove only the FMP hook manually.')
    fs.unlinkSync(file);return print({removed:file})
  }
  if(!fs.existsSync(dir))fs.mkdirSync(dir,{mode:0o700})
  need(!fs.lstatSync(dir).isSymbolicLink(),'Refusing symlinked settings')
  need(!fs.existsSync(file),'Settings exist. Use config to inspect the snippet and merge manually.')
  fs.writeFileSync(file,JSON.stringify(desired,null,2)+'\n',{flag:'wx',mode:0o600})
  print({file,activation,undo})
}
async function stdin(strict=false){
  const chunks=[]
  let n=0
  for await (const b of process.stdin) {
    n+=b.length;need(n<=2097152,'Input exceeds 2 MiB')
    chunks.push(b)
  }
  return strict?new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)):Buffer.concat(chunks).toString('utf8')
}
async function start(){
  const hook=command==='hook'
  const ev=hook ? JSON.parse(await stdin()) : {prompt:await stdin()}
  const {pre,memory:source}=front(93,{kind:'read',tag:ev.hook_event_name,hook,prompt:typeof ev.prompt==='string',attach:process.env.FMP_ATTACH_HANDOFF})
  const model=profile(process.env.FMP_PROFILE||'default')
  const cards=active(history(location(ev.cwd||process.cwd())))
  const library=loadLibrary()
  const text=pre?toolText(ev):ev.prompt
  const card=select(text,cards,model)??recall(text,library.cards,model)
  if(pre) {
    const context=guard(ev.tool_name,card)
    return print(context?{hookSpecificOutput:{hookEventName:'PreToolUse',additionalContext:context}}:{})
  }
  const root=projectRoot(ev.cwd||process.cwd()),map=inspect(root)
  let memory='',pending=''
  if(source==='pending'){
    const permitted=process.env.FMP_WORKSPACE
    if(permitted&&path.isAbsolute(permitted)&&fs.realpathSync(permitted)===root){
      const row=(await import('./continuity.mjs')).pending(root)
      if(row?.pending)pending=JSON.stringify(row.pending)
    }
  }else if(source==='full')memory=(await import('./continuity.mjs')).continuityContext(root)
  let dev='',fresh=''
  const dir=path.join(process.env.FMP_HOME||path.join(os.homedir(),'.fmp'),'development-v1')
  if(fs.existsSync(dir)) {
    try{dev=(await import('./development.mjs')).activeDevelopment(root)}
    catch{dev='FMP development state is unreadable. Review it before resuming.'}
  }
  if(fs.existsSync(dir)){
    try{
      const {current,freshness}=await import('./current.mjs')
      if(process.env.FMP_REFRESH_ON_START==='1'&&freshness(root))
        await current(['refresh'],{},root,{now:Date.now,fetch:globalThis.fetch,entry:true})
      fresh=freshness(root)
    }
    catch{fresh='Source status unavailable. Keep current versions.'}
  }
  let recommendation,unavailable=false
  // Optional discovery cannot prevent recall of a previously checked lesson.
  if(text.trim()&&text.length<=8192){
    try{recommendation=(await import('./task-entry.mjs')).recommend(text)}
    catch{unavailable=true}
  }
  const context=front(93,{kind:'context',brief:brief(card),decision:recommendation,unavailable,
    text:text.length<=32768?text.normalize('NFKC').toWellFormed():'',project:direction(map),memory,pending,development:dev,freshness:fresh},262144)
  if(hook) return print({hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext:context}})
  return print({profile:model,library:library.status,match:card?.id??null,evidence:card?.evidence??null,context,...(recommendation?{recommendation}:{})})
}

// Blood chooses the input contract before the host opens a file or reads stdin.
async function input(kind,wire){
  switch(kind){
    case 'none':return
    case 'empty':return {}
    case 'file':return readJSON(arg)
    case 'plain':return stdin()
    case 'text':return stdin(true)
    case 'normalized':return (await stdin(true)).normalize('NFKC')
    case 'strict':return (await import('./strict-record.mjs')).strictRecord(wire??await stdin(true))
    case 'json':return JSON.parse(wire??await stdin(true))
    case 'loose':return JSON.parse(await stdin())
    case 'bounded':return JSON.parse(readInput(arg,2097152))
    case 'csv':{
      const {parseCSV}=await import('./reconcile.mjs')
      return {expected:parseCSV(readInput(arg,1048576),'expected'),returned:parseCSV(readInput(arg2,1048576),'returned')}
    }
    default:throw Error('Unknown input contract')
  }
}
function readInput(file,cap){
  const stat=fs.statSync(file)
  need(stat.isFile()&&stat.size<=cap,'Supply a regular file within the size limit')
  const bytes=fs.readFileSync(file)
  need(bytes.length<=cap,'File changed during read')
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes)
}

const root=()=>projectRoot(process.cwd())
const flags=process.argv.slice(3)
// Host capability list. Only approved local module/export pairs are callable.
// A command argument cannot become an import path or property lookup.
const providers={
  current:['current'],shop:['shop','reviseShop','reviewShop','verifyShop','verifyRevision','verifyReview'],
  shift:['shift','verifyShift'],onboard:['onboard'],readiness:['assessBatch','receiveBatch','routeBatch'],
  'worker-pool':['gather'],team:['team'],'dev-improve':['improve'],'dev-cycle':['adapt','advance'],
  'dev-evolve':['compareTrial','evolve'],'dev-repair':['check','prepare'],'dev-focus':['focus'],
  'dev-examples':['examples'],'dev-checkup':['walkthrough'],development:['development'],
  exchange:['exchange','verify','route'],lessons:['first','retire'],gains:['gains'],cycle:['cycle','cycleBatch'],
  adapt:['adapt'],research:['status','launch'],discovery:['discover','useMethod','auditMethod'],ready:['checkQueue'],
  checkup:['checkup'],resolve:['resolveWork'],reconcile:['reconcile'],continuity:['resume','recent','pending'],
  refine:['headroom'],audit:['audit'],workflow:['choosePath','plan'],principles:['principles'],improve:['improve'],
  creative:['inspire','originality'],sequence:['sequence'],engine:['assess'],library:['loadLibrary']
}
async function execute(p,x){
  if(p.call){
    const {service,method,fields,option}=p.call
    need(Object.hasOwn(providers,service)&&providers[service].includes(method),'No local executor for this command')
    const host=await import('./'+service+'.mjs')
    const sources={input:()=>x,root,flags:()=>flags,mode:()=>p.mode,option:()=>option,argument:()=>arg,
      revision:()=>readJSON(arg2),files:()=>flags.map(readJSON),variation:()=>arg===undefined?0:Number(arg)}
    need(fields.every(key=>Object.hasOwn(sources,key)),'Unknown local argument')
    return host[method](...fields.map(key=>sources[key]()))
  }
  switch(p.op){
    case 'advice':return advise(p.action,x,p.capacity)
    case 'partners':{
      need(typeof x?.task==='string'&&x.task.trim()&&x.task.length<=8192&&Object.keys(x).every(k=>['task','skills','team'].includes(k)),'Expected a short task and skills')
      return (await import('./task-entry.mjs')).withSkills(x.task,x.skills,x.team)
    }
    case 'cycle':{
      const {cycle}=await import('./cycle.mjs'),cwd=root()
      const value=cycle(x,cwd,false)
      const {remember}=await import('./lessons.mjs')
      return {...value,learning:remember(cwd,[{request:x}],[{request:x,value}])}
    }
    case 'verify-pending':{
      const row=(await import('./continuity.mjs')).pending(root())
      need(row?.pending,'No current pending step. Resume locally and review.')
      const echo=JSON.parse(await stdin())
      return {...front(92,{kind:'echo',row,echo}),...row}
    }
    case 'files':case 'practice':{
      const {files}=await import('./adaptive.mjs')
      const project=(await import('./continuity.mjs')).resume(root()).project
      if(p.op==='files')return files(x,project)
      const {randomUUID}=await import('node:crypto')
      const trials=[]
      for(const suffix of ['CSV','cSv','csv','CsV']){
        const tag=randomUUID()
        trials.push(await files([tag+'.'+suffix,tag+'.csv.bak',tag+'.csv'],project,true))
      }
      return {family:'csv-filenames',trials}
    }
    case 'check-runs':{
      const stale=(await import('./engine.mjs')).restartFlags(x)
      need(stale.every((v,i)=>v===!(x[i][0]===x[i][2]&&x[i][1]===x[i][3])),'Restart verification failed')
      return {stale}
    }
    case 'save':{
      let record
      try{record=JSON.parse(await stdin())}catch{throw Error('Expected a short JSON record on standard input')}
      return (await import('./continuity.mjs')).saveCheckpoint(root(),p.mode,record,command==='forget')
    }
    case 'restart':{
      const {randomUUID}=await import('node:crypto')
      x.attempt='run-'+randomUUID().replaceAll('-','')
      ;(await import('./studio.mjs')).studio(x)
      return x
    }
    case 'studio':{
      const t=performance.now()
      const {studio}=await import('./studio.mjs')
      const report=studio(readJSON(arg),arg2?readJSON(arg2):[])
      return {...report,reviewMs:performance.now()-t}
    }
    case 'scan':{
      const paths=p.mode==='scan'?[arg||process.cwd()]:flags
      const maps=paths.map(dir=>{
        const resolved=fs.realpathSync(dir)
        need(fs.statSync(resolved).isDirectory(),'Expected a project directory')
        const map=inspect(resolved,{explicit:true})
        return {...map,plan:direction(map)||'Identify the entry point and a passing control before comparing changes.'}
      })
      return p.mode==='scan'?maps[0]:maps
    }
    case 'list':return active(history(location(process.cwd())))
    default:throw Error('No local executor for this command')
  }
}

function emit(policy,value){
  if(policy){
    const {code,compact}=front(92,{kind:'emit',rule:policy,state:value.state,action:value.action,
      failed:!!value.check?.exit,report:value.report?.state,statuses:policy==='refresh'?value.sources.map(x=>x.status):undefined})
    if(code)process.exitCode=code
    if(compact)return process.stdout.write(JSON.stringify(value)+'\n')
  }
  print(value)
}

async function run(){
  // Startup recall must work even when optional guidance is unavailable.
  if(command==='start'||command==='hook')return start()
  const {plan:p,call}=front(90,{args:process.argv.slice(2),tty:!!process.stdin.isTTY},65536)
  p.call=call
  switch(p.op){
    case 'reject':throw Error(p.note)
    case 'usage':
      console.log(p.mode)
      if(p.note){console.error(p.note);process.exitCode=2}
      return
    case 'version':return console.log('FMP '+p.note)
    case 'directory':return console.log((await import('./entry.mjs')).directory(flags,p.mode==='help'))
    case 'connect':return print({mcpServers:{fmp:{command:process.execPath,args:[here,'bridge']}}})
    case 'bridge':return (await import('./bridge.mjs')).bridge(p.note)
    case 'short':case 'suggest':case 'prompt':{
      const text=await input(p.input)
      need(text.trim() && text.length<=8192,'Supply 1 to 8192 characters of plain task text')
      const {recommend,shortRoute}=await import('./task-entry.mjs')
      const decision=recommend(text)
      if(p.op==='short')return console.log(shortRoute(text,decision))
      if(p.op==='prompt')return console.log((await import('./entry.mjs')).hint(decision)||'FMP has no clear match. Check the goal, constraints and verification method.')
      return print(decision)
    }
    case 'conduct':{
      const {spawnSync}=await import('node:child_process')
      const child=spawnSync('python3',['-I','-B',path.join(path.dirname(here),'conduct.py'),process.execPath,here,p.mode],{stdio:'inherit'})
      if(child.error)throw child.error
      process.exitCode=child.status??1
      return
    }
    case 'session':return (await import('./dev-session.mjs')).session(arg2)
    case 'companion':process.exitCode=(await import('./companions.mjs')).companion(p.mode,flags);return
    case 'live':{
      const {streamLive}=await import('./live.mjs')
      const {remember}=await import('./lessons.mjs')
      const cwd=root()
      return streamLive({cwd,journal:p.mode?((jobs,records)=>remember(cwd,jobs,records)):null})
    }
    case 'prepare':{
      const text=await input(p.input)
      need(text.trim()&&text.length<=64000,'Supply a bounded task on standard input')
      const {pending,resume}=await import('./continuity.mjs')
      const cwd=root(),row=pending(cwd)
      const style=resume(cwd).person?.data?.style
      const prefix=front(92,{kind:'prepare',style,text,pending:row?.pending?JSON.stringify(row.pending):''})
      process.stdout.write(prefix+text)
      return
    }
    case 'demo':return import('./demo.mjs')
    case 'setup':return setup(arg,p.mode==='detach')
    case 'adopt':{
      const candidate=assess(await input(p.input))
      need(candidate.eligible,'Rejected: '+candidate.decision)
      need(arg2===candidate.approval,'First review the exact lesson and evidence, then supply its approval code')
      return update(location(process.cwd()),items=>{
        versions(items,'adopt',{approval:candidate.approval})
        return {...candidate,at:new Date().toISOString()}
      })
    }
    case 'retire':case 'revert':{
      const model=profile(process.env.FMP_PROFILE||'default')
      return update(location(process.cwd()),items=>{
        const {indices,retired}=versions(items,p.op,{id:arg,profile:model})
        return {...items[indices[0]],retired,at:new Date().toISOString()}
      })
    }
  }
  if(p.stream){
    const {streamJSON}=await import('./live.mjs')
    return streamJSON(async wire=>JSON.stringify(await execute(p,await input(p.input,wire))))
  }
  return emit(p.exit_on,await execute(p,await input(p.input)))
}
run().catch(async e=>{
  if(command==='hook'){print({});return}
  process.exitCode=1
  let next='Use fmp help for command syntax.'
  try{next=(await import('./entry.mjs')).nextStep(command,arg)}catch{}
  const message=command==='status'&&!arg?'Missing research job ID.':e.message
  console.error('FMP:',message,'\nNext:',next)
})
