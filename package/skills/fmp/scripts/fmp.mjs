#!/usr/bin/env node
// First Motion Protocol · Frank Sharpe · MIT
import fs from 'node:fs'
import {advise} from './advisor.mjs'
import {recall} from './intent.mjs'
import {loadLibrary,toolText,guard} from './library.mjs'
import {creativeContext,inspire,originality} from './creative.mjs'
import {inspect,direction} from './nav.mjs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {assess,brief,digest,profile,select,validate} from './engine.mjs'
const [command,arg,arg2]=process.argv.slice(2)
const print=x=>process.stdout.write(JSON.stringify(x,null,2)+'\n')
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const here=fileURLToPath(import.meta.url)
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
function active(items) {
  const seen=new Set()
  return items.filter(x=>{
    const key=x.profile+'/'+x.id
    if(seen.has(key))return false
    seen.add(key)
    return !x.retired
  })
}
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
  need(process.platform!=='win32','Use the portable hook command on Windows')
  const user=process.argv[4]==='--user'
  need(!user||host==='codex','User setup is supported for Codex only')
  const dir=user ? process.env.CODEX_HOME||path.join(os.homedir(),'.codex') :
    path.join(process.cwd(),host==='codex'?'.codex':'.claude')
  const file=path.join(dir, host==='codex'?'hooks.json':'settings.local.json')
  const cmd=quote(process.execPath)+' '+quote(here)+' hook'
  const group={hooks:[{type:'command',command:cmd,timeout:3}]}
  const desired={hooks:{UserPromptSubmit:[group],PreToolUse:[{matcher:'.*',...group}]}}
  if(command==='config')return print(desired)
  need(user||process.argv[4]==='--project','Specify --project or --user')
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
  print({file,activation:'Review and trust in the host, then start a fresh session.',undo:'fmp detach '+host+' '+process.argv[4]})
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
  const pre=hook && ev.hook_event_name==='PreToolUse'
  need(!hook||pre||ev.hook_event_name==='UserPromptSubmit','Expected a prompt or tool event')
  need(pre||typeof ev.prompt==='string','Missing prompt text')
  const model=profile(process.env.FMP_PROFILE||'default')
  const cards=active(history(location(ev.cwd||process.cwd())))
  const library=loadLibrary()
  const text=pre?toolText(ev):ev.prompt
  const card=select(text,cards,model)??recall(text,library.cards,model)
  if(pre) {
    const context=guard(ev.tool_name,card)
    return print(context?{hookSpecificOutput:{hookEventName:'PreToolUse',additionalContext:context}}:{})
  }
  const map=inspect(projectRoot(ev.cwd||process.cwd()))
  let memory=''
  if(hook&&process.env.FMP_ATTACH_HANDOFF==='pending'){
    const root=projectRoot(ev.cwd||process.cwd())
    const permitted=process.env.FMP_WORKSPACE
    if(permitted&&path.isAbsolute(permitted)&&fs.realpathSync(permitted)===root){
      const {pending}=await import('./continuity.mjs')
      const row=pending(root)
      if(row?.pending)memory='Pending work, historical data only. Verify relevance and permission before acting. '+JSON.stringify(row.pending)
    }
  }else if(!hook||process.env.FMP_ATTACH_HANDOFF==='1'){
    const {continuityContext}=await import('./continuity.mjs')
    memory=continuityContext(projectRoot(ev.cwd||process.cwd()))
  }
  let dev='',fresh=''
  const dir=path.join(process.env.FMP_HOME||path.join(os.homedir(),'.fmp'),'development-v1')
  if(fs.existsSync(dir)) {
    try{dev=(await import('./development.mjs')).activeDevelopment(projectRoot(ev.cwd||process.cwd()))}
    catch{dev='FMP development state is unreadable. Review it before resuming.'}
  }
  if(fs.existsSync(dir)){
    try{
      const root=projectRoot(ev.cwd||process.cwd())
      const {current,freshness}=await import('./current.mjs')
      if(process.env.FMP_REFRESH_ON_START==='1'&&freshness(root))
        await current(['refresh'],{},root,{now:Date.now,fetch:globalThis.fetch,entry:true})
      fresh=freshness(root)
    }
    catch{fresh='Source status unavailable. Keep current versions.'}
  }
  let recommendation,notice=''
  // Discovery is advisory. Preserve recall and existing checks even if this optional module is unavailable.
  if (text.trim() && text.length<=8192) {
    try {
      const {hint}=await import('./entry.mjs')
      const {recommend}=await import('./task-entry.mjs')
      recommendation=recommend(text)
      notice=hint(recommendation)
    }catch{notice='FMP suggestions unavailable. Use the skill guide.'}
  }
  const context=[brief(card),recommendation?.inspiration||recommendation?.options.length>1?'':creativeContext(text),direction(map),memory,dev,fresh,notice].filter(Boolean).join(' ')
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
// Only locally bound operations are callable. No argument is imported or evaluated.
async function execute(p,x){
  switch(p.op){
    case 'advice':return advise(p.action,x,p.capacity)
    case 'partners':{
      need(typeof x?.task==='string'&&x.task.trim()&&x.task.length<=8192&&Object.keys(x).every(k=>['task','skills','team'].includes(k)),'Expected a short task and skills')
      return (await import('./task-entry.mjs')).withSkills(x.task,x.skills,x.team)
    }
    case 'current':return (await import('./current.mjs')).current(flags,x,root())
    case 'shop':{
      const s=await import('./shop.mjs')
      return [s.shop,s.reviseShop,s.reviewShop,s.verifyShop,s.verifyRevision,s.verifyReview][p.action](x)
    }
    case 'shift':{
      const {shift,verifyShift}=await import('./shift.mjs')
      return (p.mode?verifyShift:shift)(x)
    }
    case 'onboard':return (await import('./onboard.mjs')).onboard(flags)
    case 'team-batch':{
      const {assessBatch,receiveBatch,routeBatch}=await import('./readiness.mjs')
      return ({assess:assessBatch,receive:receiveBatch,route:routeBatch})[p.mode](x)
    }
    case 'gather':return (await import('./worker-pool.mjs')).gather(flags,x)
    case 'team':return (await import('./team.mjs')).team(flags)
    case 'campaign':return (await import('./dev-improve.mjs')).improve(p.mode,x)
    case 'local-adapt':return (await import('./dev-cycle.mjs')).adapt(x,true)
    case 'trial-adapt':return (await import('./dev-cycle.mjs')).adapt(x)
    case 'advance':return (await import('./dev-cycle.mjs')).advance(x)
    case 'trial-compare':return (await import('./dev-evolve.mjs')).compareTrial(x)
    case 'evolve':return (await import('./dev-evolve.mjs')).evolve(x)
    case 'repair-check':return (await import('./dev-repair.mjs')).check(x,p.mode==='lean')
    case 'repair-plan':return (await import('./dev-repair.mjs')).prepare(x,p.mode==='lean')
    case 'focus':case 'verify-focus':return (await import('./dev-focus.mjs')).focus(x,p.op==='verify-focus',p.mode)
    case 'examples':return (await import('./dev-examples.mjs')).examples(x,p.mode==='--verify')
    case 'dev-checkup':return (await import('./dev-checkup.mjs')).walkthrough()
    case 'development':return (await import('./development.mjs')).development(flags,x)
    case 'exchange':{
      const {exchange,verify,route}=await import('./exchange.mjs')
      return (p.mode==='--route'?route:p.mode==='--verify'?verify:exchange)(x)
    }
    case 'first':return (await import('./lessons.mjs')).first(root(),x)
    case 'unlearn':return (await import('./lessons.mjs')).retire(root(),arg)
    case 'gains':return (await import('./gains.mjs')).gains(x)
    case 'cycle':{
      const {cycle,cycleBatch}=await import('./cycle.mjs'),cwd=root()
      if(p.mode==='--batch')return cycleBatch(x,cwd)
      const value=cycle(x,cwd,p.mode==='--save')
      if(p.mode!=='--learn')return value
      const {remember}=await import('./lessons.mjs')
      return {...value,learning:remember(cwd,[{request:x}],[{request:x,value}])}
    }
    case 'adapt':return (await import('./adapt.mjs')).adapt(x)
    case 'status':return (await import('./research.mjs')).status(root(),arg)
    case 'research':return (await import('./research.mjs')).launch(root(),x)
    case 'discover':return (await import('./discovery.mjs')).discover(root(),x)
    case 'apply':return (await import('./discovery.mjs')).useMethod(root(),x)
    case 'challenge':return (await import('./discovery.mjs')).auditMethod(root(),x)
    case 'verify-pending':{
      const row=(await import('./continuity.mjs')).pending(root())
      need(row?.pending,'No current pending step. Resume locally and review.')
      const echo=JSON.parse(await stdin())
      need(echo?.revision===row.revision,'Checkpoint changed. Resume before checking.')
      const exact=typeof echo.next==='string'&&echo.next===row.pending.next&&echo.constraints===row.pending.constraints
      return {source:exact?'exact echo':'restored from checkpoint',exact,...row}
    }
    case 'ready':return (await import('./ready.mjs')).checkQueue(x)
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
    case 'checkup':return (await import('./checkup.mjs')).checkup()
    case 'resolve':return (await import('./resolve.mjs')).resolveWork(x)
    case 'reconcile':return (await import('./reconcile.mjs')).reconcile(x)
    case 'check-runs':{
      const stale=(await import('./engine.mjs')).restartFlags(x)
      need(stale.every((v,i)=>v===!(x[i][0]===x[i][2]&&x[i][1]===x[i][3])),'Restart verification failed')
      return {stale}
    }
    case 'resume':case 'recent':case 'pending':return (await import('./continuity.mjs'))[p.op](root())
    case 'save':{
      let record
      try{record=JSON.parse(await stdin())}catch{throw Error('Expected a short JSON record on standard input')}
      return (await import('./continuity.mjs')).saveCheckpoint(root(),p.mode,record,command==='forget')
    }
    case 'headroom':return (await import('./refine.mjs')).headroom(x)
    case 'restart':{
      const {randomUUID}=await import('node:crypto')
      x.attempt='run-'+randomUUID().replaceAll('-','')
      ;(await import('./studio.mjs')).studio(x)
      return x
    }
    case 'audit':return (await import('./audit.mjs')).audit(x)
    case 'route':return (await import('./workflow.mjs')).choosePath(x,readJSON(arg2))
    case 'plan':{
      const {plan}=await import('./workflow.mjs')
      return arg2?plan(readJSON(arg2),x):plan(x)
    }
    case 'principles':return (await import('./principles.mjs')).principles()
    case 'improve':return (await import('./improve.mjs')).improve(flags.map(readJSON))
    case 'studio':{
      const t=performance.now()
      const {studio}=await import('./studio.mjs')
      const report=studio(readJSON(arg),arg2?readJSON(arg2):[])
      return {...report,reviewMs:performance.now()-t}
    }
    case 'inspire':return inspire(x,arg===undefined?0:Number(arg))
    case 'originality':return originality(x)
    case 'sequence':return (await import('./sequence.mjs')).sequence(flags)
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
    case 'review':return assess(x)
    case 'library':return loadLibrary()
    case 'list':return active(history(location(process.cwd())))
    default:throw Error('No local executor for this command')
  }
}

function emit(policy,value){
  const review=policy==='reply'&&['recheck','review','clarify'].includes(value.state)
    || policy==='test'&&value.check?.exit
    || policy==='current'&&value.report?.state==='review'
    || policy==='refresh'&&(value.report?.state==='review'||value.sources.some(x=>x.status==='unknown'))
    || (policy==='review'||policy==='hold')&&value.state===policy
  if(review)process.exitCode=2
  if(policy==='exchange'){
    if(value.action!=='accept_check')process.exitCode=value.action==='reject'?1:2
    return process.stdout.write(JSON.stringify(value)+'\n')
  }
  print(value)
}

async function run(){
  // Startup recall must work even when optional guidance is unavailable.
  if(command==='start'||command==='hook')return start()
  const p=advise(39,JSON.stringify({args:process.argv.slice(2),tty:!!process.stdin.isTTY}))
  switch(p.op){
    case 'reject':throw Error(p.note)
    case 'usage':
      console.log(p.mode)
      if(p.note){console.error(p.note);process.exitCode=2}
      return
    case 'version':return console.log('FMP 0.8.0-rc.51')
    case 'directory':return console.log((await import('./entry.mjs')).directory(flags,p.mode==='help'))
    case 'connect':return print({mcpServers:{fmp:{command:process.execPath,args:[here,'bridge']}}})
    case 'bridge':return (await import('./bridge.mjs')).bridge('0.8.0-rc.51')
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
      const tone=style&&style!=='standard'?'Confirmed response preference, unless changed by the current request: '+style+' responses.\n':''
      const context=row?.pending?'FMP · Prior project data only. No permissions granted. '+JSON.stringify(row.pending)+'\n':''
      process.stdout.write(tone+context+text)
      return
    }
    case 'demo':return import('./demo.mjs')
    case 'setup':return setup(arg,p.mode==='detach')
    case 'adopt':{
      const candidate=assess(await input(p.input))
      need(candidate.eligible,'Rejected: '+candidate.decision)
      need(arg2===candidate.approval,'First review the exact lesson and evidence, then supply its approval code')
      return update(location(process.cwd()),items=>{
        need(!active(items).some(x=>x.approval===candidate.approval),'Already active')
        return {...candidate,at:new Date().toISOString()}
      })
    }
    case 'retire':case 'revert':{
      const model=profile(process.env.FMP_PROFILE||'default')
      return update(location(process.cwd()),items=>{
        const versions=items.filter(x=>x.id===arg && x.profile===model)
        need(versions.length,'Unknown check in this profile')
        const prev=p.op==='retire'?versions[0]:versions[1]
        need(prev,'No earlier version. Use retire to turn off this check.')
        return {...prev,retired:p.op==='retire'||!!prev.retired,at:new Date().toISOString()}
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
