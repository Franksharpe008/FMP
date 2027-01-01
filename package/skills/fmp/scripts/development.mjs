// First Motion Protocol · Frank Sharpe · MIT
// Trusted hosts supply decisions, reviewers and explicit tests. Stored text never runs as an action.
import fs from 'node:fs'
import {execFile} from 'node:child_process'
import {git,matchesTree,unchangedRecord,sessionOperation,overlapReview,groupBoundary,checkLiveHead} from './dev-workspace.mjs'
import {need,id,workspace,isolate,journal,load,commit,snapshot,stamp,subset,trial} from './dev-workspace.mjs'
import {advise} from './advisor.mjs'
import {digest,handoffGate,profile} from './engine.mjs'
import {isDeepStrictEqual} from 'node:util'
import {createTeam,assertBranch,cleanHead,currentBranch,ticket,assign,board,inspectBoard,branchPacket,approvedBranch} from './coordination.mjs'
function workflow(input){
 const result=advise(59,JSON.stringify(input),16384)
 need(!result.error&&result.permission===false,result.error||'Check the development action')
 return result
}
const catalogURL=new URL('../references/fmp-guides.json',import.meta.url)
function guides(args){
 const {version,documents}=JSON.parse(fs.readFileSync(catalogURL,'utf8'))
 const skills=Object.keys(documents).filter(x=>x.endsWith('/SKILL.md')).map(x=>x.split('/')[0])
 if(args[0]==='catalog')return {source:'FMP',version,edition:'0.8.0-rc.31',compatibilityOnly:true,commit:null,skills,license:'MIT',mode:'read-only reference'}
 const name=args[1],key=name+'/'+(args[2]||'SKILL.md')
 need(skills.includes(name)&&Object.hasOwn(documents,key),'Unknown reference or skill')
 return {source:'FMP',version,edition:'0.8.0-rc.31',license:'MIT',key,text:documents[key],related:Object.keys(documents).filter(x=>x.startsWith(name+'/')&&x!==key)}
}
const text=x=>typeof x==='string'?x:''
function line(x){need(typeof x==='string'&&x.trim()&&x.length<=500&&!/[\x00-\x1f]/.test(x),'Use a short single line of sanitized context');return x.trim()}
function preparePlan(action,input){
 const result=advise(action,JSON.stringify(input),action===29?262144:4194304)
 need(!result.error,result.error||'Review the project plan')
 return result
}
const design=x=>preparePlan(29,x)
function plan(tasks){
 const jobs=preparePlan(30,tasks)
 // A host may expand a character to multiple code points when folding
 // Unicode paths. Check the exact local fold as well as the native one.
 const used=new Set()
 for(const {files,tests} of jobs)for(const f of [...files,...tests]){
  const key=f.toLowerCase()
  need(!used.has(key),'Conflicting file ownership. Combine related tasks.')
  used.add(key)
 }
 return jobs
}
const boardItems=s=>s.tasks.map(t=>({id:t.id,state:t.state,depends:t.depends,resources:t.resources,worker:t.worker,failedFirst:!!t.red}))
function summary(s,root,op){
 let stale=false
 if(s?.team&&s.final){
  try{branchPacket(root,s)}catch{stale=true}
 }else if(op!=='active'&&s?.final&&['closed','finish'].includes(s.phase)){
  stale=stamp(snapshot(root))!==s.final.snapshot
 }
 return workflow({status:{phase:s?.phase??'idle',revision:s?.revision??0,team:!!s?.team,
  reviewed:s?.team?.review?.pass===true,verifiedRun:!!s?.final,stale,
  tasks:op!=='active'&&s?.phase==='build'?boardItems(s):undefined,
  history:op==='diagnose'?(s?.history||[]).map(({action,exit,outcome,ms})=>({action,exit,outcome,ms})):undefined}})
}
function report(s,root,op='status'){
 if(!s&&op!=='diagnose')return {phase:'idle',revision:0,ready:[],tasks:[]}
 const {phase,next,required,verified,ready,diagnosis}=summary(s,root,op)
 if(!s)return {phase,revision:0,ready:[],tasks:[],...diagnosis}
 const full=op==='history'
 return {phase,revision:s.revision,updated:s.updated,next,...(s.team?{team:{branch:s.team.branch,review:s.team.review?.pass===true,required}}:{}),design:s.design,ready,
 tasks:s.tasks.map(t=>full?t:{id:t.id,state:t.state}),...(s.final?{verified}:{}),
 ...(full?{history:s.history,baseline:s.baseline,final:s.final,decision:s.decision,approver:s.approver}:{}),...diagnosis}
}
export function activeDevelopment(root){
 const s=load(journal(root))
 if(!s)return ''
 if(s.team)assertBranch(root,s)
 return summary(s,root,'active').active
}
function consistent(s,rows,except=null){
 const owned=new Set(s.tasks.flatMap(t=>[...t.files,...t.tests]))
 for(const f of new Set([...Object.keys(s.original),...Object.keys(rows)])){
  need(owned.has(f)||s.original[f]===rows[f],'Unplanned change. Reconcile the worktree.')
 }
 for(const t of s.tasks){
  if(t.id===except)continue
  if(t.state==='done')need(t.green.files===subset(rows,[...t.files,...t.tests]),'A reviewed file changed. Reopen the task.')
  if(['open','claimed'].includes(t.state))need(subset(rows,t.files)===subset(s.original,t.files),'Implementation changed before its failing test')
 }
}
function packet(s,t){
 return {revision:s.revision,goal:s.design.goal,requirements:s.design.accept,approach:s.design.alternatives[s.design.choice],
 task:t,mode:'One worker per task. Coordinate edits only within the listed files. Review requirements separately from implementation quality.',
 prerequisites:t.depends.map(id=>({id,proof:s.tasks.find(x=>x.id===id).green.files}))}
}
function task(s,key){const t=s.tasks.find(x=>x.id===key);need(t&&s.phase==='build'&&inspectBoard(s).ready.includes(key),'Task is not ready');return t}
// Preserve the actual journal object and job references. The concurrency
// guard binds the original bytes to that object for the whole transaction.
function update(s,action,key,facts={},rows){
 const board={tasks:boardItems(s),team:!!s.team,phase:s.phase,reviewed:s.team?.review?.pass===true}
 const change=workflow({result:{board,action,key:text(key),revision:s.revision,...facts}})
 const apply=(target,fields)=>{
  for(const [name,value] of Object.entries(fields)){
   if(value===null)delete target[name]
   else target[name]=value
  }
 }
 if(change.capture)s.original=rows
 apply(s,change.project)
 if(s.team)apply(s.team,change.branch)
 for(const {index,fields} of change.tasks)apply(s.tasks[index],fields)
}
function checkpoint(s,action,facts={}){
 const decision=advise(31,JSON.stringify({action,phase:s.phase,team:!!s.team,...facts}),1024)
 need(!decision.error&&decision.permission===false&&decision.next,decision.error||'Check the development action')
 return decision.next
}
function prepare(s,root,args,x,rows,consistentGroup=false){
 const phase=args[1],single=['green','red','refactor','confirm'].includes(phase)
 need(['baseline','verify'].includes(phase)||single,'Unknown check')
 const split=single?3:2
 need(args[split]==='--'&&args[split+1],'Supply an explicit test command')
 const argv=args.slice(split+1)
 const run={action:phase,phase:s.phase,team:!!s.team,command:stamp(argv)}
 let t
 if(!single){
  // Report an unplanned edit before suggesting a new confirmation.
  if(phase==='verify'&&s.phase==='verify')consistent(s,rows)
  run.tree=stamp(rows)
  run.approved=s.approvedSnapshot
  run.previous=s.baseline?.command
  if(phase==='verify')run.jobs=s.tasks.map(a=>({state:a.state,confirm:a.confirm,snapshot:a.green?.snapshot}))
 }else{
  t=phase==='confirm'?s.tasks.find(a=>a.id===args[2]):task(s,args[2])
  Object.assign(run,{state:t?.state,worker:!!t?.worker,previous:t?.red?.command})
  if(phase!=='confirm'){
   if(!consistentGroup)consistent(s,rows,t.id)
   Object.assign(run,{testsPresent:t.tests.every(f=>Object.hasOwn(rows,f)),tests:subset(rows,t.tests),
    source:subset(rows,t.files),original:subset(s.original,t.files),
    before:phase==='red'?subset(s.original,t.tests):t.red?.tests,signal:phase==='red'?x.signal:undefined,
    feedback:t.mustChange,green:t.green?.files,
    current:t.mustChange||phase==='refactor'?subset(rows,[...t.files,...t.tests]):undefined})
  }
 }
 need(workflow({run}).next==='test','Check the development action')
 if(phase==='confirm'&&!consistentGroup)consistent(s,rows)
 const head=s.team&&['baseline','verify'].includes(phase)?cleanHead(root,s.team.branch):null
 if(s.team&&phase==='baseline')need(head===s.team.base,'Baseline commit changed')
 return {phase,t,rows,head,argv,x}
}
function runCheck(s,root,args,x){
 const prepared=prepare(s,root,args,x,snapshot(root))
 const {head,rows,argv}=prepared
 const {before,proof,log}=trial(root,argv)
 if(s.team){assertBranch(root,s);if(head)need(head===cleanHead(root,s.team.branch),'Commit changed during check')}
 need(stamp(before)===stamp(rows),'Workspace changed while starting the check')
 return applyCheck(s,prepared,proof,log)
}
function applyCheck(s,{phase,t,rows,head,x},proof,log){
 const evidence={...proof}
 if(phase==='red')evidence.tests=subset(rows,t.tests)
 if(proof.exit===0&&(phase==='green'||phase==='refactor'))evidence.files=subset(rows,[...t.files,...t.tests])
 update(s,phase,t?.id,{proof:evidence,head:head??'',matched:phase==='red'&&log.includes(x.signal)},rows)
 return proof
}
function reviewSnapshot(s,t,root,lastGroup){
 if(process.env.FMP_FAST_GROUPS==='1'&&lastGroup?.root===root&&lastGroup.tree===t.green?.snapshot&&
     matchesTree(root,lastGroup.rows,lastGroup.tree))return lastGroup.rows
 return snapshot(root)
}
function preliminary(root,s){
 return s.team&&process.env.FMP_FAST_GROUPS==='1'?sessionOperation(()=>snapshot(root),true):snapshot(root)
}
export function development(args,x={},cwd=process.cwd(),parallelReport=false,slot=null,session=null){
 const op=args[0]||'status'
 if(['catalog','guide'].includes(op))return guides(args)
 const root=workspace(cwd)
 if(op==='isolate')return isolate(root,args[1])
 const read=['board','branch-packet','handoff','verify-handoff','status','diagnose','packet','history'].includes(op)
 const file=journal(root,!read)
 let s=load(file)
 if(s?.team&&!(op==='design'&&s.phase==='closed')&&op!=='park')assertBranch(root,s)
 if(op==='board'){
  const r=board(s)
  if(s.final)try{branchPacket(root,s)}catch{r.phase='stale';r.branchReview='stale'}
  return r
 }
 if(op==='branch-packet')return branchPacket(root,s)
 if(['status','history','diagnose'].includes(op))return report(s,root,op)
 need(s||op==='design','Start a development design first')
 if(op==='handoff'||op==='verify-handoff'){
  need(s.final&&['finish','closed'].includes(s.phase)&&stamp(preliminary(root,s))===s.final.snapshot,'Missing or stale final evidence')
  const packet={protocol:'fmp/dev/1',revision:s.revision,scope:stamp(file),plan:stamp([s.design,s.tasks]),baseline:s.baseline.snapshot,tree:s.final.snapshot,proof:stamp(s.final)}
  if(s.team)packet.branchEvidence=approvedBranch(root,s)
  if(process.env.FMP_FAST_GROUPS==='1')need(unchangedRecord(file,s.revision,s),'Assignment changed during verification')
  if(op==='handoff')return packet
  const current=isDeepStrictEqual(x,packet)
  if(s.team){
   const decision=handoffGate(current,Boolean(packet.branchEvidence),false)
   need(decision==='accept_check','Stale or mismatched development receipt')
   return {matched:true,revision:s.revision,tree:packet.tree,action:'review-delivery',decision,permission:false}
  }
  need(current,'Stale or mismatched development receipt')
  return {matched:true,revision:s.revision,tree:packet.tree,action:'review-delivery'}
 }
 if(op==='packet')return packet(s,task(s,args[1]))
 need(x&&typeof x==='object'&&Number.isSafeInteger(x.revision)&&x.revision===(s?.revision??0),'Stale revision. Check dev status.')
 const rev=x.revision,model=profile(process.env.FMP_PROFILE||'default')
 const event={action:op,model,at:new Date().toISOString()}
 let proof,assigned
 if(op==='design'){
  need(!s||s.phase==='closed','A design is already open. Finish or park it first.')
  const history=s?.history??[]
  if(s)event.previous={goal:s.design.goal,decision:s.decision,verified:s.final?.snapshot}
  need(x.team===undefined||typeof x.team==='boolean','Use a boolean team option')
  s={schema:1,revision:rev,phase:'design',design:design(x),tasks:[],history}
  if(x.team)s.team=createTeam(root)
 }else if(op==='plan'){
  s.phase=checkpoint(s,op);s.tasks=plan(x.tasks)
 }else if(op==='approve'){
  s.phase=checkpoint(s,op);s.approver=id(x.by);s.approvedSnapshot=stamp(snapshot(root))
  event.plan=stamp([s.design,s.tasks]);event.by=s.approver
 }else if(op==='run'){
  if(slot&&s.team&&process.env.FMP_FAST_GROUPS==='1'&&['red','green','refactor','confirm'].includes(args[1])){
   const prepared=prepare(s,root,args,x,snapshot(root))
   const {rows,argv,phase}=prepared,tree=stamp(rows)
   const head=git(root,'rev-parse','HEAD')
   need(stamp(snapshot(root))===tree&&unchangedRecord(file,rev,s),'Stale individual test')
   return slot.run(root,argv).then(({exit,log,elapsedMs,launcher})=>probe(()=>{
    assertBranch(root,s)
    checkLiveHead(root,head)
    need(stamp(snapshot(root))===tree&&unchangedRecord(file,rev,s),'Workspace changed during individual test')
    proof=applyCheck(s,prepared,{command:stamp(argv),snapshot:tree,exit,output:digest(log),elapsedMs,launcher,at:new Date().toISOString()},log)
    Object.assign(event,{action:phase,task:args[2],exit:proof.exit,ms:proof.elapsedMs,proof})
    return record()
   }))
  }
  if(slot&&s.team&&['baseline','verify'].includes(args[1])){
   const prepared=prepare(s,root,args,x,snapshot(root))
   const {head,rows,argv,phase}=prepared
   const before=probe(()=>snapshot(root))
   need(stamp(before)===stamp(rows),'Changed input at launch')
   // Read the active revision immediately before releasing the test.
   need(unchangedRecord(file,rev,s),'Superseded check')
   return slot.run(root,argv).then(({exit,log,elapsedMs,launcher})=>overlapReview('run',()=>sessionOperation(()=>{
    assertBranch(root,s)
    need(cleanHead(root,s.team.branch)===head&&stamp(snapshot(root))===stamp(before),'Workspace changed during check')
    probe(()=>{checkLiveHead(root,head);need(currentBranch(root)===s.team.branch,'Branch changed during check')})
    proof=applyCheck(s,prepared,{command:stamp(argv),snapshot:stamp(before),exit,output:digest(log),elapsedMs,launcher,at:new Date().toISOString()},log)
    Object.assign(event,{action:phase,exit:proof.exit,ms:proof.elapsedMs,proof})
    return record()
   })))
  }
  proof=runCheck(s,root,args,x)
  Object.assign(event,{action:args[1],task:args[2]==='--'?undefined:args[2],exit:proof.exit,ms:proof.elapsedMs,proof})
 }else if(op==='dispatch'){
  assigned=assign(s,x.assignments)
  event.assignments=assigned.map(t=>({id:t.id,by:t.worker}))
 }else if(op==='branch-review'){
  need(s.team&&s.phase==='finish'&&typeof x.pass==='boolean'&&!s.team.review,'Require a pending branch review')
  const pkg=branchPacket(root,s),key=x.pass?undefined:x.id
  const by=text(x.by),note=text(x.note)
  update(s,op,key,{current:x.token===pkg.token,token:pkg.token,passed:x.pass,by,note,files:s.tasks.find(t=>t.id===key)?.green?.files})
  Object.assign(event,{by,note:note.trim(),outcome:x.pass?'pass':'changes',token:pkg.token})
  if(!x.pass)event.task=key
 }else if(op==='claim'){
  update(s,op,x.id,{by:text(x.by)})
  event.task=x.id;event.by=x.by
 }else if(op==='review'){
  const t=task(s,x.id)
  const rows=reviewSnapshot(s,t,root,session?.lastGroup)
  const files=subset(rows,[...t.files,...t.tests])
  update(s,op,t.id,{stage:text(x.stage),passed:x.pass,by:text(x.by),note:text(x.note),files,
   current:t.green?.files===files,matched:!s.team||x.token===ticket(s,t)})
  Object.assign(event,{stage:x.stage,task:t.id,outcome:x.pass?'pass':'changes',...t[x.stage]})
 }else if(op==='respond'){
  update(s,op,x.id,{response:text(x.action),files:s.tasks.find(t=>t.id===x.id)?.green?.files})
  event.reason=line(x.reason);event.outcome=x.action;event.task=x.id
 }else if(op==='debug'){
  update(s,op,x.id)
  Object.assign(event,{task:x.id,reproduction:line(x.reproduction),cause:line(x.cause),experiment:line(x.experiment)})
 }else if(op==='reopen'){
  update(s,op,x.id)
  event.reason=line(x.reason);event.task=x.id
 }else if(op==='finish'){
  const after=checkpoint(s,op,{current:s.phase==='finish'&&stamp(preliminary(root,s))===s.final?.snapshot,disposition:x.decision})
  approvedBranch(root,s)
  s.decision=x.decision;event.decision=x.decision;s.phase=after
 }else if(op==='park'){
  s.phase=checkpoint(s,op)
  event.reason=line(x.reason);s.decision='parked';delete s.final
 }else throw Error('Unknown development action')
 return record()
 function record(){
 s.history.push(event)
 commit(file,rev,s)
 if(parallelReport&&s.team&&s.final){
  // Recompute the entire packet even for the status shown after a write.
  // An observation failure here cannot reverse a committed revision.
  const full=()=>sessionOperation(()=>{
   const response=report(s,root)
   if(proof)response.check=proof
   return response
  })
  return overlapReview('branch-packet',full,true).catch(full)
 }
 const result=report(s,root)
 if(assigned)result.packets=assigned.map(t=>packet(s,t))
 if(proof)result.check=proof
 return result
 }
}

// A group represents one coherent observation of an independent set of tasks.
// The host, never the proposal, sets the executable allowlist and parallelism.
function runChild(root,argv){
 return new Promise((resolve,reject)=>{
  const start=performance.now()
  const child=execFile(argv[0],argv.slice(1),{cwd:root,encoding:'utf8',shell:false,maxBuffer:4194304,timeout:90000,killSignal:'SIGKILL'},(err,stdout,stderr)=>{
   if(err&&(err.killed||err.signal||!Number.isInteger(err.code)||err.code<1))return reject(Error('Test process interrupted'))
   resolve({exit:err?.code??0,log:stdout+'\n'+stderr,elapsedMs:Math.round(performance.now()-start)})
  })
  child.stdin?.end()
 })
}
const probe=fn=>sessionOperation(fn,true)
export async function checkGroup(phase,x,policy,notify=()=>{},pool=null){
 need(['red','green','confirm'].includes(phase)&&Object.keys(x).sort().join(' ')==='jobs revision','Unknown task group')
 const jobs=x.jobs
 need(Array.isArray(jobs)&&jobs.length>=2&&jobs.length<=32,'Expected 2 to 32 jobs')
 const ids=new Set()
 for(const j of jobs){
  need(j&&Object.keys(j).sort().join(' ')===(phase==='red'?'argv id signal':'argv id')&&
    !ids.has(id(j.id))&&policy.readOnly.some(a=>isDeepStrictEqual(a,j.argv)),'Unexpected job or command')
  ids.add(j.id)
 }
 const root=probe(()=>workspace(process.cwd())),file=journal(root),s=load(file)
 need(s?.team&&Number.isSafeInteger(x.revision)&&s.revision===x.revision,'Latest team revision required')
 const verifyTree=()=>{assertBranch(root,s);return git(root,'rev-parse','HEAD')}
 const {head,rows}=await groupBoundary(root,()=>({head:probe(verifyTree),rows:sessionOperation(()=>snapshot(root))}))
 const tree=stamp(rows)
 inspectBoard(s,{group:[...ids]})
 // All jobs have the same immutable starting snapshot. This includes checks
 // of every completed task, all unclaimed sources and every unplanned file.
 const consistentGroup=process.env.FMP_FAST_GROUPS==='1'
 if(consistentGroup)consistent(s,rows)
 const tasks=jobs.map(j=>prepare(s,root,['run',phase,j.id,'--',...j.argv],j,rows,consistentGroup))
 const verify=()=>{
  need(unchangedRecord(file,x.revision,s),'Newer assignment or stop request')
  probe(()=>need(matchesTree(root,rows,tree),'Changed working files'))
 }
 const results=new Array(tasks.length)
 const pipeline=pool&&process.env.FMP_FAST_GROUPS==='1'&&process.env.FMP_OVERLAP_CHECKS==='1'
 if(pipeline)await pool.align(tasks.map(t=>t.argv))
 let next=0,problem,observations=0
 notify(0)
 async function worker(){
  while(!problem&&next<tasks.length){
   const i=next++,argv=tasks[i].argv
   try{
    verify()
    const slot=pool?.take(argv)
    const {exit,log,elapsedMs,launcher}=await (slot?slot.run(root,argv):runChild(root,argv))
    verify()
    const proof={command:stamp(argv),snapshot:tree,exit,output:digest(log),elapsedMs,at:new Date().toISOString()}
    if(launcher)proof.launcher=launcher
    results[i]={proof,log}
    notify(++observations)
    // Only after all jobs have been assigned can a child slot be used to
    // warm a different phase. No code from that phase can run yet.
    if(pipeline&&!problem&&next===tasks.length){
     if(phase==='confirm')pool.prepareSuite()
     else pool.fill(tasks.length-observations)
    }
   }catch(error){problem=error}
  }
 }
 await Promise.all(Array.from({length:Math.min(policy.parallel,jobs.length)},worker))
 if(problem)throw problem
 await groupBoundary(root,()=>need(probe(verifyTree)===head&&sessionOperation(()=>stamp(snapshot(root)))===tree,'Evidence changed during group'))
 const checks=[],model=profile(process.env.FMP_PROFILE||'default')
 for(const [i,prepared] of tasks.entries()){
  const {proof,log}=results[i]
  const task=prepared.t.id
  applyCheck(s,prepared,proof,log)
  checks.push({id:task,proof})
  s.history.push({action:phase,task,model,at:proof.at,exit:proof.exit,ms:proof.elapsedMs,proof,group:x.revision+1})
 }
 const failed=checks.some(item=>item.proof.exit!==(phase==='red'?1:0))
 commit(file,x.revision,s)
 if(pipeline)pool.lastGroup=phase==='green'&&!failed?{root,rows,tree}:null
 return {phase:s.phase,revision:s.revision,checks,failed,permission:false}
}
