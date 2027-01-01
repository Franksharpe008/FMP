#!/usr/bin/env node
// First Motion Protocol · Frank Sharpe · MIT
import fs from 'node:fs'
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
  need(['codex','claude'].includes(host),'Choose codex or claude')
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
async function run(){
  if(command==='--version' && !arg) return console.log('FMP 0.8.0-rc.51')
  if(command==='find' || (command==='help' && arg)){
    const {directory}=await import('./entry.mjs')
    return console.log(directory(process.argv.slice(3),command==='help'))
  }
  if(command==='connect'||command==='bridge'){
    need(!arg,'No arguments expected')
    if(command==='connect')return print({mcpServers:{fmp:{command:process.execPath,args:[here,'bridge']}}})
    return (await import('./bridge.mjs')).bridge('0.8.0-rc.51')
  }
  if(command==='suggest'&&arg==='--methods'){
    need(process.argv.length===4&&!process.stdin.isTTY,'Supply a task on stdin')
    const {advise}=await import('./advisor.mjs')
    return print(advise(10,await stdin()))
  }
  if(command==='suggest'&&arg==='--skills'){
    need(process.argv.length===4&&!process.stdin.isTTY,'Expected a task and skill labels on stdin')
    const {strictRecord}=await import('./strict-record.mjs')
    const {withSkills}=await import('./task-entry.mjs')
    const x=strictRecord(await stdin(true))
    need(typeof x?.task==='string'&&x.task.trim()&&x.task.length<=8192&&Object.keys(x).every(k=>['task','skills','team'].includes(k)),'Expected a short task and skills')
    return print(withSkills(x.task,x.skills,x.team))
  }
  if(command==='suggest'||command==='prompt'){
    const short=command==='suggest'&&arg==='--short'&&process.argv.length===4
    need((!arg||short) && !process.stdin.isTTY,'Expected a task on standard input')
    const text=await stdin(true)
    need(text.trim() && text.length<=8192,'Supply 1 to 8192 characters of plain task text')
    const {hint}=await import('./entry.mjs')
    const {recommend,shortRoute}=await import('./task-entry.mjs')
    const decision=recommend(text)
    if(short)return console.log(shortRoute(text,decision))
    if(command==='prompt')return console.log(hint(decision)||'FMP has no clear match. Check the goal, constraints and verification method.')
    return print(decision)
  }
  if(command==='current'){
    const {current}=await import('./current.mjs')
    const input=!arg||['status','refresh'].includes(arg)?{}:JSON.parse(await stdin(true))
    const r=await current(process.argv.slice(3),input,projectRoot(process.cwd()))
    if(r.report?.state==='review'||arg==='refresh'&&r.sources.some(x=>x.status==='unknown'))process.exitCode=2
    return print(r)
  }
  if(command==='shop'){
    const {shop,verifyShop,reviseShop,verifyRevision,reviewShop,verifyReview}=await import('./shop.mjs')
    const methods=new Map([[undefined,shop],['--verify',verifyShop],['--revise',reviseShop],
      ['--verify-revision',verifyRevision],['--review',reviewShop],['--verify-review',verifyReview]])
    need(methods.has(arg)&&process.argv.length<=4,'Use one of the documented shop modes')
    const act=methods.get(arg)
    return print(act(JSON.parse(await stdin(true))))
  }
  if(command==='shift'){
    need(!arg||arg==='--verify'&&!arg2,'Use shift or shift --verify')
    const {shift,verifyShift}=await import('./shift.mjs')
    const result=(arg?verifyShift:shift)(JSON.parse(await stdin(true)))
    if(result.state==='hold')process.exitCode=2
    return print(result)
  }
  if(command==='onboard'){
    const {onboard}=await import('./onboard.mjs')
    const r=onboard(process.argv.slice(3))
    if(r.state==='review')process.exitCode=2
    return print(r)
  }
  if((command==='team'&&arg==='check'&&arg2==='--reply')||(command==='inspire'&&arg==='--check')){
    const team=command==='team'
    need(process.argv.length===(team?5:4)&&!process.stdin.isTTY,'Supply a JSON object containing request and reply on stdin.')
    const {advise}=await import('./advisor.mjs')
    const result=advise(team?26:27,await stdin(true),65536)
    if(['recheck','review','clarify'].includes(result.state))process.exitCode=2
    return print(result)
  }
  if(command==='team'&&arg==='check'){
    need(process.argv.length===4&&!process.stdin.isTTY,'Supply a two-job description on stdin. See references/team.md')
    const {advise}=await import('./advisor.mjs')
    return print(advise(25,(await stdin(true)).normalize('NFKC')))
  }
  if(command==='team'&&arg==='swarm'){
    need(process.argv.length===4&&!process.stdin.isTTY,'Supply JSON describing jobs, slots and handoff minutes on stdin. See references/team.md')
    const {advise}=await import('./advisor.mjs')
    const raw=await stdin(true)
    return print(advise(23,raw,393216))
  }
  if(command==='team'&&['assess','receive','route'].includes(arg)){
    const {strictRecord}=await import('./strict-record.mjs')
    const {assessBatch,receiveBatch,routeBatch}=await import('./readiness.mjs')
    const f=arg==='assess'?assessBatch:arg==='route'?routeBatch:receiveBatch
    need(!arg2||arg2==='--stream'&&process.argv.length===5,'Use --stream or a single JSON request')
    if(!arg2)return print(f(strictRecord(await stdin(true))))
    const {streamJSON}=await import('./live.mjs')
    return streamJSON(line=>JSON.stringify(f(strictRecord(line))))
  }
  if(command==='team'&&arg==='gather'){
    const {gather}=await import('./worker-pool.mjs')
    const result=await gather(process.argv.slice(3),JSON.parse(await stdin(true)))
    if(result.state==='hold')process.exitCode=2
    return print(result)
  }
  if(command==='team'){
    const {team}=await import('./team.mjs')
    return print(await team(process.argv.slice(3)))
  }
  if(command==='dev'&&arg==='improve'){
    need(process.argv.length===5&&['begin','status','record','recover','close'].includes(arg2),'Choose a campaign operation')
    const {improve}=await import('./dev-improve.mjs')
    const {strictRecord}=await import('./strict-record.mjs')
    return print(improve(arg2,strictRecord(await stdin(true))))
  }
  if(command==='dev'&&arg==='evolve'&&arg2==='--adapt-local'){
    need(process.argv.length===5,'Use one recovery operation')
    const {adapt}=await import('./dev-cycle.mjs')
    const {strictRecord}=await import('./strict-record.mjs')
    return print(adapt(strictRecord(await stdin(true)),true))
  }
  if(command==='dev'&&arg==='evolve'&&['--adapt','--advance'].includes(arg2)){
    need(process.argv.length===5,'Use one improvement operation')
    const {adapt,advance}=await import('./dev-cycle.mjs')
    const {strictRecord}=await import('./strict-record.mjs')
    return print((arg2==='--adapt'?adapt:advance)(strictRecord(await stdin(true))))
  }
  if(command==='dev'&&arg==='evolve'){
    need(process.argv.length===4||(process.argv.length===5&&arg2==='--compare'),'Use dev evolve or dev evolve --compare')
    const {evolve,compareTrial}=await import('./dev-evolve.mjs')
    const {strictRecord}=await import('./strict-record.mjs')
    return print((arg2==='--compare'?compareTrial:evolve)(strictRecord(await stdin(true))))
  }
  if(command==='dev'&&arg==='conduct'){
    need(process.argv.length===5 && ['--prepare','--run'].includes(arg2),'Expected a manifest via stdin and explicit --prepare or --run')
    const {spawnSync}=await import('node:child_process')
    const p=spawnSync('python3',['-I','-B',path.join(path.dirname(here),'conduct.py'),process.execPath,here,arg2],{stdio:'inherit'})
    if(p.error)throw p.error
    process.exitCode=p.status??1
    return
  }
  if(command==='dev'&&arg==='repair'){
    need(process.argv.length===4||(process.argv.length===5&&['--check','--screen','--lean'].includes(arg2)),'Invalid repair operation')
    const {prepare,check}=await import('./dev-repair.mjs')
    const {strictRecord}=await import('./strict-record.mjs')
    return print((['--check','--screen'].includes(arg2)?check:prepare)(strictRecord(await stdin(true)),['--lean','--screen'].includes(arg2)))
  }
  if(command==='dev'&&arg==='focus'){
    need(process.argv.length===4||(process.argv.length===5&&['--verify','--rank','--rank-verify'].includes(arg2)),'Invalid source operation')
    const {focus}=await import('./dev-focus.mjs')
    const {strictRecord}=await import('./strict-record.mjs')
    return print(focus(strictRecord(await stdin(true)),['--verify','--rank-verify'].includes(arg2),arg2?.startsWith('--rank')?'priority':'original'))
  }
  if(command==='dev'&&arg==='examples'){
    need(process.argv.length===4||(process.argv.length===5&&arg2==='--verify'),'Use dev examples or dev examples --verify')
    const {examples}=await import('./dev-examples.mjs')
    const {strictRecord}=await import('./strict-record.mjs')
    return print(examples(strictRecord(await stdin(true)),arg2==='--verify'))
  }
  if(command==='dev'&&arg==='session'){
    need(process.argv.length<=5,'Provide only a trusted test command list')
    const {session}=await import('./dev-session.mjs')
    return session(arg2)
  }
  if(command==='dev'&&arg==='checkup'){
    need(!arg2,'dev checkup takes no arguments')
    const {walkthrough}=await import('./dev-checkup.mjs')
    return print(walkthrough())
  }
  if(command==='dev'){
    const {development}=await import('./development.mjs')
    const ro=['board','branch-packet','handoff','catalog','guide','packet','status','history','diagnose','isolate']
    const input=!arg||ro.includes(arg)?{}:JSON.parse(await stdin(true))
    const result=development(process.argv.slice(3),input)
    if(result.check?.exit&&process.argv[4]!=='red')process.exitCode=2
    return print(result)
  }
  if(command==='roll-call'||command==='scratch-that'){
    const {companion}=await import('./companions.mjs')
    process.exitCode=companion(command,process.argv.slice(3));return
  }
  if(command==='exchange'){
    const flags=process.argv.slice(3)
    need(flags.every(k=>['--stream','--verify','--route'].includes(k))&&new Set(flags).size===flags.length&&!(flags.includes('--route')&&flags.includes('--verify')),'Use exchange [--verify|--route] [--stream]')
    const {exchange,verify,route}=await import('./exchange.mjs')
    const check=flags.includes('--route')?route:flags.includes('--verify')?verify:exchange
    if(flags.includes('--stream')){
      const {streamJSON}=await import('./live.mjs')
      return streamJSON(wire=>JSON.stringify(check(JSON.parse(wire))))
    }
    const value=check(JSON.parse(await stdin(true)))
    if(value.action!=='accept_check')process.exitCode=value.action==='reject'?1:2
    return process.stdout.write(JSON.stringify(value)+'\n')
  }
  if(command==='live'){
    need(process.argv.length===3||(arg==='--learn'&&process.argv.length===4),'Use live or live --learn')
    const cwd=projectRoot(process.cwd())
    const {streamLive}=await import('./live.mjs')
    const {remember}=await import('./lessons.mjs')
    return streamLive({cwd,journal:arg?((jobs,records)=>remember(cwd,jobs,records)):null})
  }
  if(command==='first'||command==='unlearn'){
    const {first,retire}=await import('./lessons.mjs')
    const cwd=projectRoot(process.cwd())
    need(process.argv.length===(command==='first'?3:4),'Use first with stdin or unlearn with a field name')
    const out=command==='first'?first(cwd,JSON.parse(await stdin(true))):retire(cwd,arg)
    if(out.state==='review')process.exitCode=2
    return print(out)
  }
  if(command==='gains'){
    need(process.argv.length===3,'Supply only the evidence document on standard input')
    const {gains}=await import('./gains.mjs')
    const result=gains(JSON.parse(await stdin(true)))
    if(result.state==='review')process.exitCode=2
    return print(result)
  }
  if(command==='cycle'&&arg==='--learn'){
    need(process.argv.length===4,'Use cycle --learn on its own')
    const cwd=projectRoot(process.cwd())
    const request=JSON.parse(await stdin(true))
    const {cycle}=await import('./cycle.mjs')
    const {remember}=await import('./lessons.mjs')
    const value=cycle(request,cwd)
    const learning=remember(cwd,[{request}],[{request,value}])
    if(value.state==='review')process.exitCode=2
    return print({...value,learning})
  }
  if(command==='cycle'&&arg==='--batch'){
    need(process.argv.length===4,'Batch work is read-only. Use cycle --batch alone')
    const {cycleBatch}=await import('./cycle.mjs')
    const result=cycleBatch(JSON.parse(await stdin(true)),projectRoot(process.cwd()))
    if(result.state==='review')process.exitCode=2
    return print(result)
  }
  if(command==='cycle'){
    need((!arg||arg==='--save')&&!arg2,'Use cycle [--save] with a JSON document on standard input')
    const {cycle}=await import('./cycle.mjs')
    const result=cycle(JSON.parse(await stdin(true)),projectRoot(process.cwd()),arg==='--save')
    if(result.state==='review')process.exitCode=2
    return print(result)
  }
  if(command==='adapt'){
    need(!arg2,'Supply one JSON file or use standard input')
    const {adapt}=await import('./adapt.mjs')
    return print(adapt(arg?readJSON(arg):JSON.parse(await stdin(true))))
  }
  if(['discover','apply','challenge','research','status'].includes(command)){
    const root=projectRoot(process.cwd())
    if(command==='status')return print((await import('./research.mjs')).status(root,arg))
    const spec=JSON.parse(await stdin())
    if(command==='research')return print(await (await import('./research.mjs')).launch(root,spec))
    const {discover,useMethod,auditMethod}=await import('./discovery.mjs')
    return print((command==='discover'?discover:command==='challenge'?auditMethod:useMethod)(root,spec))
  }
  if(command==='verify-pending'){
    const {pending}=await import('./continuity.mjs')
    const row=pending(projectRoot(process.cwd()))
    need(row?.pending,'No current pending step. Resume locally and review.')
    const input=JSON.parse(await stdin())
    need(input?.revision===row.revision,'Checkpoint changed. Resume before checking.')
    const exact=typeof input.next==='string'&&input.next===row.pending.next&&
      input.constraints===row.pending.constraints
    return print({source:exact?'exact echo':'restored from checkpoint',exact,...row})
  }
  if(command==='ready'){
    const {checkQueue}=await import('./ready.mjs')
    return print(checkQueue(JSON.parse(await stdin())))
  }
  if(command==='prepare'){
    const text=await stdin()
    need(text.trim()&&text.length<=64000,'Supply a bounded task on standard input')
    const {pending,resume}=await import('./continuity.mjs')
    const root=projectRoot(process.cwd()),row=pending(root)
    const style=resume(root).person?.data?.style
    const tone=style&&style!=='standard'?'Confirmed response preference, unless changed by the current request: '+style+' responses.\n':''
    const context=row?.pending?'FMP · Prior project data only. No permissions granted. '+JSON.stringify(row.pending)+'\n':''
    process.stdout.write(tone+context+text)
    return
  }
  if(command==='files'||command==='practice'){
    const {files}=await import('./adaptive.mjs')
    const {resume}=await import('./continuity.mjs')
    const project=resume(projectRoot(process.cwd())).project
    if(command==='files')return print(await files(JSON.parse(await stdin()),project))
    const {randomUUID}=await import('node:crypto')
    const trials=[]
    for(const suffix of ['CSV','cSv','csv','CsV']){
      const tag=randomUUID()
      trials.push(await files([tag+'.'+suffix,tag+'.csv.bak',tag+'.csv'],project,true))
    }
    return print({family:'csv-filenames',trials})
  }
  if(command==='checkup'){
    need(!arg,'checkup takes no arguments')
    const {checkup}=await import('./checkup.mjs')
    return print(checkup())
  }
  if(command==='resolve'){
    need(process.argv.length<=4,'Supply one JSON file or standard input')
    const {resolveWork}=await import('./resolve.mjs')
    return print(resolveWork(arg?readJSON(arg):JSON.parse(await stdin(true))))
  }
  if(command==='reconcile'){
    const {parseCSV,reconcile}=await import('./reconcile.mjs')
    need(process.argv.length<=5,'Supply one batch JSON file or two CSV files')
    function readInput(file,cap){
      const stat=fs.statSync(file)
      need(stat.isFile()&&stat.size<=cap,'Supply a regular file within the size limit')
      const bytes=fs.readFileSync(file)
      need(bytes.length<=cap,'File changed during read')
      return new TextDecoder('utf-8',{fatal:true}).decode(bytes)
    }
    const input=arg2?{expected:parseCSV(readInput(arg,1048576),'expected'),
      returned:parseCSV(readInput(arg2,1048576),'returned')}:
      JSON.parse(arg?readInput(arg,2097152):await stdin(true))
    const result=reconcile(input)
    if(result.state==='review')process.exitCode=2
    return print(result)
  }
  if(command==='check-runs'){
    const {restartFlags}=await import('./engine.mjs')
    const rows=arg?readJSON(arg):JSON.parse(await stdin())
    const stale=restartFlags(rows)
    need(stale.every((v,i)=>v===!(rows[i][0]===rows[i][2]&&rows[i][1]===rows[i][3])),'Restart verification failed')
    return print({stale})
  }
  if(['resume','pending','recent','checkpoint','preferences','forget'].includes(command)){
    const {resume,recent,pending,saveCheckpoint}=await import('./continuity.mjs')
    const root=projectRoot(process.cwd())
    if(command==='resume')return print(resume(root))
    if(command==='pending')return print(pending(root))
    if(command==='recent')return print(recent(root))
    const kind=command==='forget'?arg:command==='checkpoint'?'work':'person'
    let record
    try{record=JSON.parse(await stdin())}catch{throw Error('Expected a short JSON record on standard input')}
    return print(saveCheckpoint(root,kind,record,command==='forget'))
  }
  if(command==='headroom'){
    const {headroom}=await import('./refine.mjs')
    return print(headroom(arg?readJSON(arg):JSON.parse(await stdin())))
  }
  if(command==='restart'){
    const {randomUUID}=await import('node:crypto')
    need(arg&&process.argv.length===4,'Give a studio plan')
    const plan=readJSON(arg)
    const {studio}=await import('./studio.mjs')
    plan.attempt='run-'+randomUUID().replaceAll('-','')
    studio(plan)
    return print(plan)
  }
  if(command==='audit'){
    const {audit}=await import('./audit.mjs')
    return print(audit(arg?readJSON(arg):JSON.parse(await stdin())))
  }
  if(command==='route'){
    need(arg&&arg2&&process.argv.length===5,'Give a current scope and a record of earlier trials')
    const {choosePath}=await import('./workflow.mjs')
    return print(choosePath(readJSON(arg),readJSON(arg2)))
  }
  if(command==='plan'){
    need(arg&&process.argv.length<=5,'Supply a plan and optional revision')
    const {plan}=await import('./workflow.mjs')
    const first=readJSON(arg)
    return print(arg2?plan(readJSON(arg2),first):plan(first))
  }
  if(command==='principles')return print((await import('./principles.mjs')).principles())
  if(command==='improve'){
    const files=process.argv.slice(3)
    need(files.length<=24,'Use at most 24 trials')
    const {improve}=await import('./improve.mjs')
    return print(improve(files.map(readJSON)))
  }
  if(command==='studio'){
    need(arg,'Supply a studio plan and optional observations')
    const t=performance.now()
    const {studio}=await import('./studio.mjs')
    const report=studio(readJSON(arg),arg2?readJSON(arg2):[])
    return print({...report,reviewMs:performance.now()-t})
  }
  if(command==='inspire'&&arg==='--brainstorm'){
    need(!arg2&&!process.stdin.isTTY,'Supply a creative brief on stdin')
    const {advise}=await import('./advisor.mjs')
    return print(advise(4,await stdin()))
  }
  if(command==='inspire')return print(inspire(await stdin(),arg===undefined?0:Number(arg)))
  if(command==='originality'){
    need(arg,'Give a JSON file of directions and prior work')
    if(!arg2)return print(originality(readJSON(arg)))
    const files=process.argv.slice(3)
    need(files.length<=24,'Compare at most 24 revisions per session')
    const {sequence}=await import('./sequence.mjs')
    return print(await sequence(files))
  }
  if(command==='scan'||command==='scan-many'){
    const paths=command==='scan'?[arg||process.cwd()]:process.argv.slice(3)
    need(paths.length>0&&paths.length<=256,'Give 1–256 explicit local directories')
    const maps=paths.map(dir=>{
      const resolved=fs.realpathSync(dir)
      need(fs.statSync(resolved).isDirectory(),'Expected a project directory')
      const map=inspect(resolved,{explicit:true})
      return {...map,plan:direction(map)||'Identify the entry point and a passing control before comparing changes.'}
    })
    return print(command==='scan'?maps[0]:maps)
  }
  if(command==='demo')return import('./demo.mjs')
  if(['config','attach','detach'].includes(command))return setup(arg,command==='detach')
  if(command==='hook'||command==='start'){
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
  if(command==='review'||command==='adopt') {
    need(arg,'Provide an evidence file')
    const candidate=assess(readJSON(arg))
    if(command==='review')return print(candidate)
    need(candidate.eligible,'Rejected: '+candidate.decision)
    need(arg2===candidate.approval,'First review the exact lesson and evidence, then supply its approval code')
    return update(location(process.cwd()),items=>{
      need(!active(items).some(x=>x.approval===candidate.approval),'Already active')
      return {...candidate,at:new Date().toISOString()}
    })
  }
  if(command==='library')return print(loadLibrary())
  if(command==='list')return print(active(history(location(process.cwd()))))
  if(command==='retire'||command==='revert'){
    const model=profile(process.env.FMP_PROFILE||'default')
    return update(location(process.cwd()),items=>{
      const versions=items.filter(x=>x.id===arg && x.profile===model)
      need(versions.length,'Unknown check in this profile')
      const prev=command==='retire'?versions[0]:versions[1]
      need(prev,'No earlier version. Use retire to turn off this check.')
      return {...prev,retired:command==='retire'||!!prev.retired,at:new Date().toISOString()}
    })
  }
  console.log(`FMP · First Motion Protocol · Frank Sharpe
Usage   fmp COMMAND [arguments]

Start here
  resume                       Read the current project handoff
  pending                      See the next unfinished step
  find [WORDS] [--json]        Browse all capabilities or search for a task
  help NAME                    See command usage and its guide, e.g. fmp help status
  help activation | glossary   Understand permissions and vocabulary
  prompt                       Return a plain-text guide suggestion for a local model
  connect                      Print portable MCP client settings
  bridge                       Run the read-only MCP server over standard I/O
  suggest --methods           Match a task to up to three published methods and checks
  suggest [--short]            Suggest a guide from stdin as JSON or a one-line local summary
  start                        Recall project checks and suggest a route from stdin

Schedules and coordination
  shop [--verify]              Plan or refine multi-stage jobs and check the handoff
  shop --revise                Replan duration changes before production starts
  shop --verify-revision       Check a revision against current and previous inputs
  shop --review                Compare a revision, fresh plan and optional outside plan
  shop --verify-review         Recheck every alternative against the current work
  shift [--verify]             Check or independently recheck a machine schedule
  onboard EXPECTED.csv RETURNED.csv [--template map.json | --map map.json]
                               Propose column names or check using a reviewed map
  team assess | receive | route  Check current batch facts with Blood, optionally --stream
  team check [--reply]        Check a two-job brief for conflicts, dependencies and time savings
  team swarm                  Estimate a safe wave from shared reads, writes and costs\n  team gather -- EXEC          Collect isolated, untrusted worker proposals
  team export PATH             Create an isolated opt-in agent connector
  dev session [TESTS]          Reuse a local controller with fixed test commands
  dev improve begin|record|status|recover|close   Keep an isolated improvement history
  dev evolve [--compare|--adapt|--advance]       Learn from scoped first attempts and compare with working behavior
  dev repair [--check]         Prepare or preflight a repair, without executing it
  dev focus [--verify]         Rank approved Python source for a blind repair
  dev board                    Read team assignments and pending reviews
  dev dispatch                 Assign independent work in one transaction
  dev branch-packet            Inspect branch evidence before final review
  dev branch-review            Record a branch review or reopen affected work
  dev checkup                  Verify a development handoff in an isolated Git project
  current status | refresh      Inspect the local watch list or explicitly refresh public metadata
  dev conduct --run            Run one authorized isolated Python repair from a trusted job on stdin
  dev status | dev catalog     Resume a development workflow or inspect the available guides
  checkup                      Try a correction in a fresh process, offline
  exchange [--verify|--route] [--stream] Check an fmp/1 request or recheck its receipt against the current task
  live [--learn]               Read revisioned JSON Lines, one workspace per process
  first | unlearn FIELD        Retrieve checked methods, or retire a learned shortcut
  gains                        Audit every registered pair including reserved work
  cycle --learn                Check a job and retain scoped evidence for first
  cycle --batch                Check a list of independent jobs in one process
  cycle [--save]               Combine checks and identify the next improvement via stdin
  roll-call check ...          Audit completion, duplicates and restarts with Python
  scratch-that ...             Check document revisions and protected exceptions with Python
  adapt [JOB.json]             Inspect a source excerpt and validate paired trials
  resolve [WORK.json]          Verify structured work and repair failed fields
  reconcile EXPECTED.csv RETURNED.csv
                               Check a batch. Exit 2 means review the findings
  reconcile [BATCH.json]       Read JSON from a file or standard input
  files                        Check a JSON list of CSV filenames via stdin
  discover                     Find a method from examples supplied via stdin
  apply                        Try a saved method on new JSON input via stdin
  resume                       Read the local project handoff

Continue a project
  pending | recent | checkpoint | preferences | forget work|person
  prepare | verify-pending | ready | practice | challenge | research | status JOB

Inspect and improve
  scan [directory] | scan-many DIR... | start | review FILE | adopt FILE CODE
  list | retire ID | revert ID | check-runs [FILE] | headroom [FILE]
  restart PLAN | audit [FILE] | route SCOPE RECORD | plan FILE [EDIT]
  inspire [variation | --brainstorm | --check] | originality FILE... | studio PLAN [OBSERVATIONS]
  improve FILE... | principles | demo | library

Connect a host
  config codex|claude | attach or detach codex|claude --project | hook
  Codex also supports --user. Installation never activates a host by itself.`)
  if(command&&!['help','--help','-h'].includes(command)){
    console.error('FMP: Unknown command. Use fmp find or fmp help to choose a command.')
    process.exitCode=2
  }
}
run().catch(async e=>{
  if(command==='hook'){print({});return}
  process.exitCode=1
  let next='Use fmp help for command syntax.'
  try{next=(await import('./entry.mjs')).nextStep(command,arg)}catch{}
  const message=command==='status'&&!arg?'Missing research job ID.':e.message
  console.error('FMP:',message,'\nNext:',next)
})
