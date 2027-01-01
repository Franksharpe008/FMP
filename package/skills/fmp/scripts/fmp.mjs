#!/usr/bin/env node
// First Motion Protocol · Frank Sharpe · MIT
import fs from 'node:fs'
import {isatty} from 'node:tty'
import {advise,need} from './advisor.mjs'
import core from './core.cjs'
import {readInput,stdin,strictRecord} from './strict-record.mjs'
import {memoryPolicy as front} from './memory-port.mjs'
import {facts,query} from './intent.mjs'
import {randomUUID} from 'node:crypto'
import {pinned,toolText} from './library.mjs'
import {inspect} from './nav.mjs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {assess,digest,profile} from './engine.mjs'
const installed=new URL(import.meta.url).search==='?installed'
if(installed&&process.argv[2]==='dev'&&process.argv.length<=5){
  const mode=front(581,process.argv.slice(2))
  if(mode)process.argv[4]=mode
}
const [command,arg,arg2]=process.argv.slice(2)
const print=x=>process.stdout.write(JSON.stringify(x,null,2)+'\n')
const here=fileURLToPath(import.meta.url)
const readJSON=file=>JSON.parse(readInput(file,2097152,false))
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
  const {indices,retired}=front(action==='open'?380:146,{action,items,...options})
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
  const link=p=>fs.lstatSync(p).isSymbolicLink()
  const step=(facts,op)=>need(front(180,{remove,...facts})===op,'Invalid settings operation')
  if(remove){
    const exists=fs.existsSync(file),probe={exists,linked:exists&&(link(dir)||link(file))}
    step(probe,'inspect')
    step({...probe,exact:JSON.stringify(readJSON(file))===JSON.stringify(desired)},'detach')
    fs.unlinkSync(file);return print({removed:file})
  }
  if(!fs.existsSync(dir))fs.mkdirSync(dir,{mode:0o700})
  const linked=link(dir)
  step({linked,exists:!linked&&fs.existsSync(file)},'create')
  fs.writeFileSync(file,JSON.stringify(desired,null,2)+'\n',{flag:'wx',mode:0o600})
  print({file,activation,undo})
}
async function start(hook,value){
  const ev=hook?value:{prompt:value}
  const model=process.env.FMP_PROFILE||'default',prompt=typeof ev.prompt==='string'
  const {pre,memory:source,discover,context}=front(379,{model,tag:ev.hook_event_name,hook,prompt,attach:process.env.FMP_ATTACH_HANDOFF,
    size:prompt?ev.prompt.length:0,nonblank:prompt&&!!ev.prompt.trim()})
  const text=pre?toolText(ev):ev.prompt,{task,terms}=query(text)
  const local=history(location(ev.cwd||process.cwd()),'open',{model,terms}).selected[0]
  const library=pinned(local?undefined:{model,task,terms}),card=local??library.cards[0]
  if(pre)return front(149,{hook,facts:{kind:'tool',name:String(ev.tool_name),lesson:card?JSON.stringify(card.lesson):''}})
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
  if(discover){
    try{recommendation=(await import('./task-entry.mjs')).recommend(text)}
    catch{unavailable=true}
  }
  const result=front(149,{hook,model,library:library.status,selected:card?.id,map,development,fresh,
    facts:{kind:'context',lesson:JSON.stringify(card?.lesson),decision:recommendation,unavailable,
      text:context?text.normalize('NFKC').toWellFormed():'',memory,pending}},524288)
  if(!hook)result.evidence=card?.evidence??null
  return result
}

// Blood chooses the input contract before the host opens a file or reads stdin.
async function input(read,wire){
  if(!read)return
  const {source,parser,limit,fatal,columns,failure}=read
  if(source==='empty')return {}
  if(columns){
    const {parseCSV}=await import('./reconcile.mjs')
    return Object.fromEntries(columns.map((name,i)=>[name,parseCSV(readInput(flags[i],limit,fatal),name)]))
  }
  try{
    const decode=parser==='strict'?strictRecord:
      parser==='json'?JSON.parse:text=>parser?text.normalize(parser):text
    return decode(source==='file'?readInput(arg,limit,fatal):wire??await stdin(fatal,limit))
  }catch(e){if(failure)throw Error(failure);throw e}
}
const root=()=>projectRoot(process.cwd())
const flags=process.argv.slice(3)
// The execution engine checks a complete signature before import or file I/O.
// Only plain identifiers may cross the boundary, so delimiters are unambiguous.
function allowed(service,method,fields){
  if(!Array.isArray(fields)||![service,method,...fields].every(k=>typeof k==='string'&&/^[a-z][A-Za-z-]*$/.test(k)))return false
  const name=Buffer.from(service+'.'+method+'('+fields.join(',')+')')
  const p=core.blood_alloc(name.length,16)>>>0
  if(!p)return false
  try{
    new Uint8Array(core.memory.buffer,p,name.length).set(name)
    return core.command_target(p,name.length)===1
  }finally{core.blood_free(p,name.length)}
}
async function execute(route,x){
  const {plan:p,call}=route
  if(call){
    const {service,method,fields,option}=call
    need(allowed(service,method,fields),'No local executor for this command')
    const host=await import('./'+service+'.mjs')
    const sources={input:()=>x,root,flags:()=>flags,mode:()=>p.mode,option:()=>option,argument:()=>arg,second:()=>arg2,note:()=>p.note,
      revision:()=>readJSON(arg2),files:()=>flags.map(readJSON),variation:()=>arg===undefined?0:Number(arg)}
    need(fields.every(key=>Object.hasOwn(sources,key)),'Unknown local argument')
    return host[method](...fields.map(key=>sources[key]()))
  }
  switch(p.op){
    case 'open':return start(p.mode==='hook',x)
    case 'advice':return advise(p.action,x,p.capacity)
    case 'guide':return (await import('./task-entry.mjs')).guide(p.mode,x)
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
    case 'check-runs':return (await import('./bridge.mjs')).checkedRuns(x,'Restart verification failed')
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
      const io={stdio:'inherit'}
      if(installed&&p.mode==='--prepare'){
        try{
          const raw=fs.readFileSync(0,'utf8'),v=strictRecord(raw)
          const object=!!v&&typeof v==='object'&&!Array.isArray(v)
          const fields=front(582,{object,sealed:object&&('contract' in v||'snapshot' in v),
            configured:object&&Object.hasOwn(v,'retroPlus'),empty:object&&!Object.keys(v).length})
          io.stdio=['pipe','inherit','inherit']
          io.input=raw.replace('{','{'+fields)
        }catch{
          console.error('FMP requires one unsealed JSON job with unique fields. See fmp help dev conduct.')
          return 2
        }
      }
      const child=spawnSync('python3',['-I','-B',path.join(path.dirname(here),'conduct.py'),process.execPath,here,p.mode],io)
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
  const ids=command==='practice'?Array.from({length:4},()=>randomUUID()):command==='restart'?[randomUUID()]:[]
  const route=front(145,{args:process.argv.slice(2),tty:isatty(0),ids,
    node:process.execPath,script:here,windows:process.platform==='win32'},262144)
  if(route.line!==undefined){
    console.log(route.line)
    if(route.diagnostic)console.error(route.diagnostic)
    process.exitCode=route.code
    return
  }
  const p=route.plan
  if(!p)return print(route)
  const invoke=async wire=>execute(route,await input(route.read,wire))
  if(p.stream){
    const {streamJSON}=await import('./live.mjs')
    return streamJSON(async wire=>JSON.stringify(await invoke(wire)))
  }
  return emit(p.exit_on,await invoke())
}
run().catch(async e=>{
  if(command==='hook'){print({});return}
  process.exitCode=1
  let hint
  try{hint=front(502,{command,argument:arg})}catch{}
  console.error('FMP:',hint?.message||e.message,'\nNext:',hint?.next||'Use fmp help for command syntax.')
})
