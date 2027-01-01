// First Motion Protocol · Frank Sharpe · MIT
// Trusted hosts supply decisions, reviewers and explicit tests. Stored text never runs as an action.
import fs from 'node:fs'
import {startCheck} from './dev-reserve.mjs'
import {git,matchesTree,unchangedRecord,sessionOperation,overlapReview,groupBoundary,checkLiveHead} from './dev-workspace.mjs'
import {worktree,need,workspace,isolate,journal,load,commit,snapshot,stamp,subset,trial,keys,receipt,fastGroups,readerFlags} from './dev-workspace.mjs'
import {handoffGate,profile} from './engine.mjs'
import {isDeepStrictEqual} from 'node:util'
import {createTeam,assertBranch,cleanHead,currentBranch,ticket,assign,board,boardFacts,branchPacket,approvedBranch} from './coordination.mjs'
const catalogURL=new URL('../references/fmp-guides.json',import.meta.url)
function guides([op,name,file]){
 const {version,documents}=JSON.parse(fs.readFileSync(catalogURL,'utf8'))
 return worktree(117,{op,name,file,version,documents},65536).guide
}
const text=x=>typeof x==='string'?x:''
function staleBranch(root,s){
 try{branchPacket(root,s);return false}catch{return true}
}
function report(s,root,op='status'){
 const activeOnly=op==='active'
 const stale=!!s?.final&&(s.team?staleBranch(root,s):
  !activeOnly&&['closed','finish'].includes(s.phase)&&stamp(snapshot(root))!==s.final.snapshot)
 const status={...boardFacts(!s||activeOnly?{team:s?.team,tasks:[]}:s),phase:s?.phase??'idle',revision:s?.revision??0,
  verifiedRun:!!s?.final,stale,history:op==='diagnose'?s?.history||[]:undefined}
 const {active,report,diagnosis}=worktree(117,{op,status,updated:s?.updated,branch:s?.team?.branch,design:s?.design},262144)
 if(activeOnly)return active
 if(s&&op==='history')Object.assign(report,{tasks:s.tasks,history:s.history,baseline:s.baseline,final:s.final,decision:s.decision,approver:s.approver})
 return Object.assign(report,diagnosis)
}
export function activeDevelopment(root){
 const s=load(journal(root))
 if(!s)return ''
 if(s.team)assertBranch(root,s)
 return report(s,root,'active')
}
function packets(s,tasks){
 const proofs=Object.fromEntries(s.tasks.map(t=>[t.id,t.green?.files]))
 return worktree(452,{revision:s.revision,design:s.design,tasks,proofs},tasks.length*262144).packets
}
const task=(s,key)=>s.tasks[worktree(211,{board:boardFacts(s),key:text(key)}).index]
// Preserve the actual journal object and job references. The concurrency
// guard binds the original bytes to that object for the whole transaction.
function applyChange(s,{edits,capture},rows){
 if(capture)s.original=rows
 const targets=[s,s.team,...s.tasks]
 for(const [i,name,value] of edits){
  if(value===null)delete targets[i][name]
  else targets[i][name]=value
 }
}
function prepare(s,root,phase,rows,jobs,args,pool){
 const marks=s.tasks.flatMap(t=>[...t.files,...t.tests].map(name=>[s.original?.[name],rows[name]]))
 const changed=s.original&&Object.keys({...s.original,...rows}).filter(f=>s.original[f]!==rows[f]).length
 const command=i=>args?.[i]==='--'&&args[i+1]?stamp(args.slice(i+1)):''
 const commands=jobs.map(x=>({key:text(args?args[2]:x.id),suite:command(2),task:args?command(3):x.argv[0]?stamp(x.argv):'',
  signal:phase==='red'&&x.signal!==undefined?x.signal:''}))
 const {items,pipeline,suite}=worktree(551,{action:text(phase),board:boardFacts(s),tasks:s.tasks,commands,marks,changed,
  tree:commands[0].suite?stamp(rows):undefined,approved:s.approvedSnapshot,baseline:s.baseline?.command,
  pool:!!pool,...readerFlags()},32768)
 const tasks=jobs.map((x,i)=>{
  const {offset,head:check,base,...evidence}=items[i],head=check?cleanHead(root,s.team.branch):null
  if(base)need(head===s.team.base,'Baseline commit changed')
  return {phase,evidence,rows,head,argv:args?args.slice(offset):[...x.argv],x}
 })
 return {tasks,pipeline,suite}
}
function runCheck(s,root,prepared){
 const {head,rows,argv}=prepared
 const {before,proof,log}=trial(root,argv)
 if(s.team){assertBranch(root,s);if(head)need(head===cleanHead(root,s.team.branch),'Commit changed during check')}
 need(stamp(before)===stamp(rows),'Workspace changed while starting the check')
 return {proof,log}
}
function recordChecks(s,tasks,results,{model,at},expected){
 const {phase,rows}=tasks[0]
 const items=tasks.map(({evidence,head,x},i)=>({...evidence,head:head??'',proof:results[i].proof,
  matched:phase==='red'&&results[i].log.includes(x.signal)}))
 const report=worktree(691,{board:boardFacts(s),phase,revision:s.revision,model,at,items,expected},524288)
 applyChange(s,report,rows)
 s.history.push(...report.events)
 return report
}
function reviewSnapshot(s,t,root,lastGroup){
 if(fastGroups()&&lastGroup?.root===root&&lastGroup.tree===t.green?.snapshot&&
     matchesTree(root,lastGroup.rows,lastGroup.tree))return lastGroup.rows
 return snapshot(root)
}
function preliminary(root,s){
 return s.team&&fastGroups()?sessionOperation(()=>snapshot(root),true):snapshot(root)
}
export function development(args,x={},cwd=process.cwd(),parallelReport=false,slot=null,session=null){
 const op=args[0]||'status',{kind,write,field}=worktree(210,text(op))
 if(kind==='guide')return guides(args)
 const root=workspace(cwd)
 if(kind==='isolate')return isolate(root,args[1])
 const file=journal(root,write)
 let s=load(file)
 if(s?.team&&!(op==='design'&&s.phase==='closed')&&op!=='park')assertBranch(root,s)
 if(op==='board'){
  const r=board(s)
  if(s.final&&staleBranch(root,s))r.phase=r.branchReview='stale'
  return r
 }
 if(op==='branch-packet')return branchPacket(root,s)
 if(kind==='report')return report(s,root,op)
 need(s||op==='design','Start a development design first')
 if(kind==='handoff'){
  const {packet}=worktree(311,{phase:s.phase,revision:s.revision,scope:stamp(file),plan:stamp([s.design,s.tasks]),
   baseline:s.baseline?.snapshot,tree:s.final?.snapshot,proof:s.final&&stamp(s.final),observed:s.final&&stamp(preliminary(root,s))})
  if(s.team)packet.branchEvidence=approvedBranch(root,s)
  if(fastGroups())need(unchangedRecord(file,s.revision,s),'Assignment changed during verification')
  if(op==='handoff')return packet
  const current=isDeepStrictEqual(x,packet)
  const decision=s.team?handoffGate(current,Boolean(packet.branchEvidence),false):undefined
  return worktree(163,{current,decision,team:!!s.team,revision:s.revision,tree:packet.tree}).review
 }
 if(op==='packet')return packets(s,[task(s,args[1])])[0]
 need(x&&typeof x==='object'&&Number.isSafeInteger(x.revision)&&x.revision===(s?.revision??0),'Stale revision. Check dev status.')
 const rev=x.revision,model=profile(process.env.FMP_PROFILE||'default')
 const event={action:op,model,at:new Date().toISOString()}
 let prepared,assigned
 if(kind==='edit'||kind==='project'){
  let token,files
  if(op==='branch-review'){
   need(s.team&&s.phase==='finish'&&typeof x.pass==='boolean'&&!s.team.review,'Require a pending branch review')
   token=branchPacket(root,s).token
  }else if(op==='review'){
   const t=task(s,x.id)
   files=subset(reviewSnapshot(s,t,root,session?.lastGroup),[...t.files,...t.tests])
   if(s.team)token=ticket(s,t)
  }
  const edit=kind==='edit'
  const facts=edit?{board:boardFacts(s),token,files,key:text(x.id),submitted:text(x.token),marks:s.tasks.map(t=>text(t.green?.files))}:
   {phase:s?.phase,goal:s?.design?.goal,decision:s?.decision,verified:s?.final?.snapshot,
    observed:op==='finish'&&s.phase==='finish'?stamp(preliminary(root,s)):undefined}
  const plan=worktree(edit?690:366,{action:op,revision:rev,input:field?{[field]:x[field]}:x,...facts},edit?65536:4194560)
  const {project}=plan.change??{}
  if(edit)applyChange(s,plan)
  else if(plan.fresh){
   s={...project,history:s?.history??[]}
   if(plan.team)s.team=createTeam(root)
  }else{
   // Check the host Unicode fold as well as the native one.
   if(plan.fold)worktree(214,project.tasks.flatMap(t=>[...t.files,...t.tests].map(f=>f.toLowerCase())))
   if(plan.approval){project.approvedSnapshot=stamp(snapshot(root));event.plan=stamp([s.design,s.tasks])}
   if(plan.close)approvedBranch(root,s)
   Object.assign(s,project)
  }
  Object.assign(event,plan.fields)
 }else if(op==='run'){
  prepared=prepare(s,root,args[1],snapshot(root),[x],args).tasks[0]
  const {head,rows,argv}=prepared
  if(slot&&s.team&&(head||fastGroups())){
   const tree=stamp(rows),initial=head||git(root,'rev-parse','HEAD')
   const boundary=(start,live=true)=>{
    const same=live&&stamp(start&&head?probe(()=>snapshot(root)):snapshot(root))===tree
    worktree(254,{start,suite:!!head,same,current:same&&(start||!head)&&unchangedRecord(file,rev,s)})
   }
   boundary(true)
   return slot.run(root,argv).then(result=>{
    const finish=()=>{
     assertBranch(root,s)
     if(head){
      boundary(false,cleanHead(root,s.team.branch)===head)
      probe(()=>{checkLiveHead(root,head);need(currentBranch(root)===s.team.branch,'Branch changed during check')})
     }else{
      checkLiveHead(root,initial)
      boundary(false)
     }
     return record(receipt(argv,tree,result))
    }
    return head?overlapReview('run',()=>sessionOperation(finish)):probe(finish)
   })
  }
  return record(runCheck(s,root,prepared))
 }else if(kind==='dispatch'){
  assigned=assign(s,x.assignments,event)
 }else throw Error('Unknown development action')
 return record()
 function record(observation){
  const proof=observation?.proof
  if(proof)recordChecks(s,[prepared],[observation],event)
  else s.history.push(event)
  commit(file,rev,s)
  const response=()=>{
   const result=report(s,root)
   if(proof)result.check=proof
   return result
  }
  if(parallelReport&&s.team&&s.final){
   // Recheck the entire packet. A failed observation cannot reverse a commit.
   const full=()=>sessionOperation(response)
   return overlapReview('branch-packet',full,true).catch(full)
  }
  const result=response()
  if(assigned)result.packets=packets(s,assigned)
  return result
 }
}

// A group represents one coherent observation of an independent set of tasks.
// The host, never the proposal, sets the executable allowlist and parallelism.
const probe=fn=>sessionOperation(fn,true)
export async function checkGroup(phase,x,policy,notify=()=>{},pool=null){
 const jobs=x.jobs
 const observed=Array.isArray(jobs)&&jobs.length<=32?jobs.map(j=>({keys:keys(j),id:text(j?.id),
  allowed:policy.readOnly.some(a=>isDeepStrictEqual(a,j?.argv))})):[]
 const {expected}=worktree(160,{phase:text(phase),keys:keys(x),jobs:observed})
 const root=probe(()=>workspace(process.cwd())),file=journal(root),s=load(file)
 need(s?.team&&Number.isSafeInteger(x.revision)&&s.revision===x.revision,'Latest team revision required')
 const verifyTree=()=>{assertBranch(root,s);return git(root,'rev-parse','HEAD')}
 const {head,rows}=await groupBoundary(root,()=>({head:probe(verifyTree),rows:sessionOperation(()=>snapshot(root))}))
 const tree=stamp(rows)
 // All jobs have the same immutable starting snapshot. This includes checks
 // of every completed task, all unclaimed sources and every unplanned file.
 const {tasks,pipeline,suite}=prepare(s,root,phase,rows,jobs,null,pool)
 const verify=()=>{
  need(unchangedRecord(file,x.revision,s),'Newer assignment or stop request')
  probe(()=>need(matchesTree(root,rows,tree),'Changed working files'))
 }
 const results=new Array(tasks.length)
 if(pipeline)await pool.align(tasks.map(t=>t.argv))
 let next=0,problem,observations=0
 notify(0)
 async function worker(){
  while(!problem&&next<tasks.length){
   const i=next++,argv=tasks[i].argv
   try{
    verify()
    const slot=pool?.take(argv)
    const result=await (slot?slot.run(root,argv):startCheck(root,argv).observe())
    verify()
    results[i]=receipt(argv,tree,result,true)
    notify(++observations)
    // Only after all jobs have been assigned can a child slot be used to
    // warm a different phase. No code from that phase can run yet.
    if(pipeline&&!problem&&next===tasks.length){
     if(suite)pool.prepareSuite()
     else pool.fill(tasks.length-observations)
    }
   }catch(error){problem=error}
  }
 }
 await Promise.all(Array.from({length:Math.min(policy.parallel,jobs.length)},worker))
 if(problem)throw problem
 await groupBoundary(root,()=>need(probe(verifyTree)===head&&sessionOperation(()=>stamp(snapshot(root)))===tree,'Evidence changed during group'))
 const {checks,failed,reuse}=recordChecks(s,tasks,results,{model:profile(process.env.FMP_PROFILE||'default')},expected)
 commit(file,x.revision,s)
 if(pipeline)pool.lastGroup=reuse?{root,rows,tree}:null
 return {phase:s.phase,revision:s.revision,checks,failed,permission:false}
}
