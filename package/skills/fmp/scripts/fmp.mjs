#!/usr/bin/env node
// First Motion Protocol · Frank Sharpe · MIT
import fs from 'node:fs'
import {advise} from './advisor.mjs'
import {facts,recall} from './intent.mjs'
import {randomUUID} from 'node:crypto'
import {loadLibrary,toolText} from './library.mjs'
import {inspect} from './nav.mjs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {assess,digest,profile,select} from './engine.mjs'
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
function history(home,action='list',options={}){
  const file=path.join(home,'history.json')
  const rows=fs.existsSync(file)?readJSON(file):[]
  need(Array.isArray(rows)&&rows.length<=512,'Invalid history')
  const items=rows.map(c=>({facts:facts(c),eligible:c?.eligible===true,scoped:c?.profile!==undefined,
    retired:!!c?.retired,approval:typeof c?.approval==='string'?c.approval:''}))
  const {indices,retired}=front(146,{action,items,...options})
  return {rows,selected:indices.map(i=>rows[i]),retired}
}
function update(action,card){
  const options=card?{approval:card.approval}:{profile:profile(process.env.FMP_PROFILE||'default'),id:arg}
  const home=location(process.cwd()),lock=path.join(home,'writing'),staging=path.join(lock,'new')
  fs.mkdirSync(home,{recursive:true,mode:0o700})
  fs.mkdirSync(lock,{mode:0o700})
  try{
    const {rows,selected,retired}=history(home,action,options)
    const next=card??{...selected[0],retired}
    next.at=new Date().toISOString()
    fs.writeFileSync(staging,JSON.stringify([next,...rows]),{mode:0o600,flag:'wx'})
    fs.renameSync(staging,path.join(home,'history.json'))
    print(next)
  }finally{fs.rmSync(staging,{force:true});fs.rmdirSync(lock)}
}
function setup({user,folder,filename,desired,activation,undo},remove){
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
  const cards=history(location(ev.cwd||process.cwd())).selected
  const library=loadLibrary()
  const text=pre?toolText(ev):ev.prompt
  const card=select(text,cards,model)??recall(text,library.cards,model)
  if(pre)return print(front(149,{hook,facts:{kind:'tool',name:String(ev.tool_name),lesson:card?JSON.stringify(card.lesson):''}}))
  const root=projectRoot(ev.cwd||process.cwd()),map=inspect(root)
  let memory='',pending=''
  if(source==='pending'){
    const permitted=process.env.FMP_WORKSPACE
    if(permitted&&path.isAbsolute(permitted)&&fs.realpathSync(permitted)===root){
      const row=(await import('./continuity.mjs')).pending(root)
      if(row?.pending)pending=JSON.stringify(row.pending)
    }
  }else if(source==='full')memory=(await import('./continuity.mjs')).continuityContext(root)
  let development='',fresh=''
  const dir=path.join(process.env.FMP_HOME||path.join(os.homedir(),'.fmp'),'development-v1')
  if(fs.existsSync(dir)) {
    try{development=(await import('./development.mjs')).activeDevelopment(root)}catch{development=null}
    try{
      const {current,freshness}=await import('./current.mjs')
      if(process.env.FMP_REFRESH_ON_START==='1'&&freshness(root))
        await current(['refresh'],{},root,{now:Date.now,fetch:globalThis.fetch,entry:true})
      fresh=freshness(root)
    }
    catch{fresh=null}
  }
  let recommendation,unavailable=false
  // Optional discovery cannot prevent recall of a previously checked lesson.
  if(text.trim()&&text.length<=8192){
    try{recommendation=(await import('./task-entry.mjs')).recommend(text)}
    catch{unavailable=true}
  }
  const result=front(149,{hook,model,library:library.status,selected:card?.id,map,development,fresh,
    facts:{kind:'context',lesson:JSON.stringify(card?.lesson),decision:recommendation,unavailable,
      text:text.length<=32768?text.normalize('NFKC').toWellFormed():'',memory,pending}},524288)
  if(!hook)result.evidence=card?.evidence??null
  print(result)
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
    case 'record':
      try{return JSON.parse(await stdin())}catch{throw Error('Expected a short JSON record on standard input')}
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
  bridge:['bridge'],'dev-session':['session'],companions:['companion'],current:['current'],shop:['shop','reviseShop','reviewShop','verifyShop','verifyRevision','verifyReview'],
  shift:['shift','verifyShift'],onboard:['onboard'],readiness:['assessBatch','receiveBatch','routeBatch'],
  'worker-pool':['gather'],team:['team'],'dev-improve':['improve'],'dev-cycle':['adapt','advance'],
  'dev-evolve':['compareTrial','evolve'],'dev-repair':['check','prepare'],'dev-focus':['focus'],
  'dev-examples':['examples'],'dev-checkup':['walkthrough'],development:['development'],
  exchange:['exchange','verify','route'],lessons:['first','retire'],gains:['gains'],cycle:['cycle','cycleBatch'],
  adapt:['adapt'],research:['status','launch'],discovery:['discover','useMethod','auditMethod'],ready:['checkQueue'],
  checkup:['checkup'],resolve:['resolveWork'],reconcile:['reconcile'],continuity:['resume','recent','pending','saveCheckpoint'],
  refine:['headroom'],audit:['audit'],workflow:['choosePath','plan'],principles:['principles'],improve:['improve'],
  creative:['inspire','originality'],sequence:['sequence'],engine:['assess'],library:['loadLibrary']
}
async function execute(route,x){
  const {plan:p,call}=route
  if(call){
    const {service,method,fields,option}=call
    need(Object.hasOwn(providers,service)&&providers[service].includes(method),'No local executor for this command')
    const host=await import('./'+service+'.mjs')
    const sources={input:()=>x,root,flags:()=>flags,mode:()=>p.mode,option:()=>option,argument:()=>arg,second:()=>arg2,note:()=>p.note,
      revision:()=>readJSON(arg2),files:()=>flags.map(readJSON),variation:()=>arg===undefined?0:Number(arg)}
    need(fields.every(key=>Object.hasOwn(sources,key)),'Unknown local argument')
    return host[method](...fields.map(key=>sources[key]()))
  }
  switch(p.op){
    case 'advice':return advise(p.action,x,p.capacity)
    case 'guide':{
      const partners=p.mode==='partners',raw=partners?x?.task:x
      const size=typeof raw==='string'?raw.length:0
      const task=size&&size<=8192?raw.trim().replace(/\s+/g,' '):''
      const normalized=partners?'':task.normalize('NFKC').trim().replace(/\s+/gu,' ')
      const reply=front(147,{mode:p.mode,size,task,normalized,folded:normalized.toLowerCase(),
        keys:partners&&task?Object.keys(x).slice(0,4):undefined},131072)
      if(!partners)return reply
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
    case 'files':{
      const {files}=await import('./adaptive.mjs')
      const project=(await import('./continuity.mjs')).resume(root()).project
      if(!route.attempts)return files(x,project)
      const trials=[]
      for(const batch of route.attempts)trials.push(await files(batch,project,true))
      return {family:p.mode,trials}
    }
    case 'check-runs':{
      const stale=(await import('./engine.mjs')).restartFlags(x)
      need(stale.every((v,i)=>v===!(x[i][0]===x[i][2]&&x[i][1]===x[i][3])),'Restart verification failed')
      return {stale}
    }
    case 'restart':{
      x.attempt=route.attempt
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
      const maps=route.paths.map(dir=>{
        const resolved=fs.realpathSync(dir)
        need(fs.statSync(resolved).isDirectory(),'Expected a project directory')
        return inspect(resolved,{explicit:true})
      })
      return front(148,{maps,single:p.mode==='scan'},1048576)
    }
    case 'list':return history(location(process.cwd())).selected
    case 'adopt':{
      const card=assess(x)
      front(146,{action:'approve',eligible:card.eligible,reason:card.decision,approval:card.approval,supplied:arg2})
      return update(p.op,card)
    }
    case 'retire':case 'revert':return update(p.op)
    case 'conduct':{
      const {spawnSync}=await import('node:child_process')
      const child=spawnSync('python3',['-I','-B',path.join(path.dirname(here),'conduct.py'),process.execPath,here,p.mode],{stdio:'inherit'})
      if(child.error)throw child.error
      return child.status??1
    }
    case 'live':{
      const {streamLive}=await import('./live.mjs')
      const {remember}=await import('./lessons.mjs')
      const cwd=root()
      return streamLive({cwd,journal:p.mode?((jobs,records)=>remember(cwd,jobs,records)):null})
    }
    case 'prepare':{
      need(x.trim()&&x.length<=64000,'Supply a bounded task on standard input')
      const {pending,resume}=await import('./continuity.mjs')
      const cwd=root(),row=pending(cwd),style=resume(cwd).person?.data?.style
      const prefix=front(92,{kind:'prepare',style,text:x,pending:row?.pending?JSON.stringify(row.pending):''})
      return process.stdout.write(prefix+x)
    }
    case 'demo':return import('./demo.mjs')
    case 'setup':return setup(route.settings,p.mode==='detach')
    default:throw Error('No local executor for this command')
  }
}

function emit(policy,value){
  if(policy==='silent')return
  if(policy==='line')return console.log(value)
  if(policy==='status'){process.exitCode=value;return}
  if(policy){
    const {code,compact}=front(92,{kind:'emit',rule:policy,state:value.state,action:value.action,
      failed:!!value.check?.exit,report:value.report?.state,statuses:policy==='refresh'?value.sources.map(x=>x.status):undefined})
    if(code)process.exitCode=code
    if(compact)return process.stdout.write(JSON.stringify(value)+'\n')
  }
  print(value)
}

async function run(){
  if(command==='start'||command==='hook')return start()
  const ids=command==='practice'?Array.from({length:4},()=>randomUUID()):command==='restart'?[randomUUID()]:[]
  const route=front(145,{args:process.argv.slice(2),tty:!!process.stdin.isTTY,ids,
    node:process.execPath,script:here,windows:process.platform==='win32'},262144)
  if(route.line!==undefined){
    console.log(route.line)
    if(route.diagnostic)console.error(route.diagnostic)
    process.exitCode=route.code
    return
  }
  const p=route.plan
  if(!p)return print(route)
  const invoke=async wire=>execute(route,await input(p.input,wire))
  if(p.stream){
    const {streamJSON}=await import('./live.mjs')
    return streamJSON(async wire=>JSON.stringify(await invoke(wire)))
  }
  return emit(p.exit_on,await invoke())
}
run().catch(async e=>{
  if(command==='hook'){print({});return}
  process.exitCode=1
  let next='Use fmp help for command syntax.'
  try{next=(await import('./entry.mjs')).nextStep(command,arg)}catch{}
  const message=command==='status'&&!arg?'Missing research job ID.':e.message
  console.error('FMP:',message,'\nNext:',next)
})
