// First Motion Protocol · Frank Sharpe · MIT
// Trusted hosts supply decisions, reviewers and explicit tests. Stored text never runs as an action.
import fs from 'node:fs'
import {execFile} from 'node:child_process'
import {git,matchesTree,unchangedRecord,sessionOperation,overlapReview,groupBoundary,checkLiveHead} from './dev-workspace.mjs'
import {worktree,need,id,workspace,isolate,journal,load,commit,snapshot,stamp,subset,trial} from './dev-workspace.mjs'
import {advise} from './advisor.mjs'
import {digest,handoffGate,profile} from './engine.mjs'
import {isDeepStrictEqual} from 'node:util'
import {createTeam,assertBranch,cleanHead,currentBranch,ticket,assign,board,boardFacts,inspectBoard,branchPacket,approvedBranch} from './coordination.mjs'
const catalogURL=new URL('../references/fmp-guides.json',import.meta.url)
function guides([op,name,file]){
 const {version,documents}=JSON.parse(fs.readFileSync(catalogURL,'utf8'))
 return worktree(117,{op,name,file,version,documents},65536).guide
}
const text=x=>typeof x==='string'?x:''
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
function report(s,root,op='status'){
 let stale=false
 if(s?.team&&s.final){
  try{branchPacket(root,s)}catch{stale=true}
 }else if(op!=='active'&&s?.final&&['closed','finish'].includes(s.phase)){
  stale=stamp(snapshot(root))!==s.final.snapshot
 }
 const status={phase:s?.phase??'idle',revision:s?.revision??0,team:!!s?.team,
  reviewed:s?.team?.review?.pass===true,verifiedRun:!!s?.final,stale,
  tasks:s&&op!=='active'?boardFacts(s).tasks:undefined,history:op==='diagnose'?s?.history||[]:undefined}
 const {active,report,diagnosis}=worktree(117,{op,status,updated:s?.updated,branch:s?.team?.branch,design:s?.design},262144)
 if(op==='active')return active
 if(s&&op==='history')Object.assign(report,{tasks:s.tasks,history:s.history,baseline:s.baseline,final:s.final,decision:s.decision,approver:s.approver})
 return Object.assign(report,diagnosis)
}
export function activeDevelopment(root){
 const s=load(journal(root))
 if(!s)return ''
 if(s.team)assertBranch(root,s)
 return report(s,root,'active')
}
function consistent(s,rows,except){
 const changed=Object.keys({...s.original,...rows}).filter(f=>s.original[f]!==rows[f])
 const tasks=s.tasks.map(({id,state,files,tests,green})=>({id,state,files,tests,proof:green?.files,
  current:state==='done'&&id!==except?subset(rows,[...files,...tests]):undefined}))
 // A plan has at most 32 owners with 32 files and 32 tests each.
 worktree(118,{tasks,except,changed:changed.length<=2048?changed:null})
}
function packet(s,task){
 const proofs=Object.fromEntries(s.tasks.map(t=>[t.id,t.green?.files]))
 return worktree(117,{op:'packet',revision:s.revision,design:s.design,task,proofs},262144).packet
}
function task(s,key){const t=s.tasks.find(x=>x.id===key);need(t&&s.phase==='build'&&inspectBoard(s).ready.includes(key),'Task is not ready');return t}
// Preserve the actual journal object and job references. The concurrency
// guard binds the original bytes to that object for the whole transaction.
function update(s,action,key,facts={},rows,event){
 const result={board:boardFacts(s),action,key:text(key),revision:s.revision,...facts}
 const {change,fields}=event?worktree(119,result,32768):{change:worktree(59,{result})}
 if(event)Object.assign(event,fields)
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
 const {next}=worktree(31,{action,phase:s.phase,team:!!s.team,...facts},1024)
 need(next,'Check the development action')
 return next
}
function prepare(s,root,args,x,rows,consistentGroup=false){
 const phase=args[1],command=i=>args[i]==='--'&&!!args[i+1]
 const marks=s.tasks.map(t=>({command:t.red?.command,tests:t.red?.tests,files:t.green?.files,
  snapshot:t.green?.snapshot,confirm:t.confirm,feedback:t.mustChange}))
 const {run,offset,index,tree,sources,current,inspect}=worktree(159,{action:text(phase),key:text(args[2]),
  board:boardFacts(s),marks,suiteCommand:command(2),taskCommand:command(3),grouped:consistentGroup,
  approved:s.approvedSnapshot,baseline:s.baseline?.command})
 const argv=args.slice(offset),t=s.tasks[index]
 run.command=stamp(argv)
 if(inspect==='before')consistent(s,rows,t?.id)
 if(tree)run.tree=stamp(rows)
 if(sources){
  run.testsPresent=t.tests.every(f=>Object.hasOwn(rows,f))
  run.tests=subset(rows,t.tests)
  run.source=subset(rows,t.files)
  run.original=subset(s.original,t.files)
  if(phase==='red'){run.before=subset(s.original,t.tests);run.signal=x.signal}
  if(current)run.current=subset(rows,[...t.files,...t.tests])
 }
 need(worktree(59,{run}).next==='test','Check the development action')
 if(inspect==='after')consistent(s,rows)
 const head=s.team&&tree?cleanHead(root,s.team.branch):null
 if(s.team&&phase==='baseline')need(head===s.team.base,'Baseline commit changed')
 return {phase,t,rows,head,argv,x}
}
function runCheck(s,root,prepared){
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
  const decision=s.team?handoffGate(current,Boolean(packet.branchEvidence),false):undefined
  return worktree(163,{current,decision,team:!!s.team,revision:s.revision,tree:packet.tree}).review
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
  const prepared=prepare(s,root,args,x,snapshot(root))
  const {head,rows,argv}=prepared
  if(slot&&s.team&&(head||process.env.FMP_FAST_GROUPS==='1')){
   const tree=stamp(rows),initial=head||git(root,'rev-parse','HEAD')
   if(head){
    need(stamp(probe(()=>snapshot(root)))===tree,'Changed input at launch')
    need(unchangedRecord(file,rev,s),'Superseded check')
   }else need(stamp(snapshot(root))===tree&&unchangedRecord(file,rev,s),'Stale individual test')
   return slot.run(root,argv).then(({exit,log,elapsedMs,launcher})=>{
    const finish=()=>{
     assertBranch(root,s)
     if(head){
      need(cleanHead(root,s.team.branch)===head&&stamp(snapshot(root))===tree,'Workspace changed during check')
      probe(()=>{checkLiveHead(root,head);need(currentBranch(root)===s.team.branch,'Branch changed during check')})
     }else{
      checkLiveHead(root,initial)
      need(stamp(snapshot(root))===tree&&unchangedRecord(file,rev,s),'Workspace changed during individual test')
     }
     proof=applyCheck(s,prepared,{command:stamp(argv),snapshot:tree,exit,output:digest(log),elapsedMs,launcher,at:new Date().toISOString()},log)
     return record()
    }
    return head?overlapReview('run',()=>sessionOperation(finish)):probe(finish)
   })
  }
  proof=runCheck(s,root,prepared)
 }else if(op==='dispatch'){
  assigned=assign(s,x.assignments)
  event.assignments=assigned.map(t=>({id:t.id,by:t.worker}))
 }else if(op==='branch-review'){
  need(s.team&&s.phase==='finish'&&typeof x.pass==='boolean'&&!s.team.review,'Require a pending branch review')
  const pkg=branchPacket(root,s),key=x.pass?undefined:x.id
  update(s,op,key,{input:x,current:x.token===pkg.token,token:pkg.token,files:s.tasks.find(t=>t.id===key)?.green?.files},null,event)
 }else if(op==='review'){
  const t=task(s,x.id)
  const rows=reviewSnapshot(s,t,root,session?.lastGroup)
  const files=subset(rows,[...t.files,...t.tests])
  update(s,op,t.id,{input:x,files,current:t.green?.files===files,matched:!s.team||x.token===ticket(s,t)},null,event)
 }else if(['claim','respond','debug','reopen','park'].includes(op)){
  const files=op==='respond'?s.tasks.find(t=>t.id===x.id)?.green?.files:undefined
  update(s,op,x.id,{input:x,files},null,event)
 }else if(op==='finish'){
  const after=checkpoint(s,op,{current:s.phase==='finish'&&stamp(preliminary(root,s))===s.final?.snapshot,disposition:x.decision})
  approvedBranch(root,s)
  s.decision=x.decision;event.decision=x.decision;s.phase=after
 }else throw Error('Unknown development action')
 return record()
 function record(){
 if(proof)Object.assign(event,{action:args[1],task:args[2]==='--'?undefined:args[2],exit:proof.exit,ms:proof.elapsedMs,proof})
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
 const jobs=x.jobs,keys=v=>Object.keys(v||{}).sort().join(' ')
 const observed=Array.isArray(jobs)&&jobs.length<=32?jobs.map(j=>({keys:keys(j),id:text(j?.id),
  allowed:policy.readOnly.some(a=>isDeepStrictEqual(a,j?.argv))})):[]
 const {ids,expected}=worktree(160,{phase:text(phase),keys:keys(x),jobs:observed})
 const root=probe(()=>workspace(process.cwd())),file=journal(root),s=load(file)
 need(s?.team&&Number.isSafeInteger(x.revision)&&s.revision===x.revision,'Latest team revision required')
 const verifyTree=()=>{assertBranch(root,s);return git(root,'rev-parse','HEAD')}
 const {head,rows}=await groupBoundary(root,()=>({head:probe(verifyTree),rows:sessionOperation(()=>snapshot(root))}))
 const tree=stamp(rows)
 inspectBoard(s,{group:ids})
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
 const failed=checks.some(item=>item.proof.exit!==expected)
 commit(file,x.revision,s)
 if(pipeline)pool.lastGroup=phase==='green'&&!failed?{root,rows,tree}:null
 return {phase:s.phase,revision:s.revision,checks,failed,permission:false}
}
