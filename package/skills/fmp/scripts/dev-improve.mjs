// First Motion Protocol · Frank Sharpe · MIT. Only the host can commit a campaign revision.
import {workspace,journal,load,commit,need,stamp} from './dev-workspace.mjs'
import {bindTrial} from './dev-evolve.mjs'
import {campaign,phase,advance} from './dev-cycle.mjs'
const exact=(x,k)=>need(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(' ')===k,'Unexpected improvement input')
function view(s,current=phase(s)){
 const {progress,next,action}=current
 const task=action==='attempt'?s.tasks[s.history.events.length]:action==='challenge'?s.tasks.find(v=>v.id===next.case):null
 const tactic=action==='attempt'?{method:progress.trial,...progress.recipe}:action==='challenge'?{method:next.method,guide:next.guide,format:next.format}:null
 return {token:stamp(s),action,task,tactic,permission:false,firstPass:progress.passed,recovered:next.recovered,required:progress.required,
  size:s.history.size,incumbent:s.incumbent,candidate:s.candidate,currentGoal:s.history.goal,decision:s.closed,round:s.round,
  previous:s.archive.at(-1)??null,remaining:next.remaining,scope:progress.scope,history:current.history}
}
const checkScope=scope=>bindTrial({scope}).scope
function start(q,prior,binding){
 exact(q,'candidate goal incumbent scope tasks token')
 const {incumbent,candidate,goal,tasks}=q
 // Preserve field-specific diagnostics before the typed wire decoder.
 need(typeof candidate==='string'&&typeof incumbent==='string','Expected a short ID')
 need(Array.isArray(tasks),'Require distinct strategies and a bounded draw')
 for(const t of tasks){
  exact(t,'fresh id input')
  need(typeof t.id==='string','Expected a short ID')
  need(typeof t.input==='string','Bind an exact input')
  need(typeof t.fresh==='boolean','Invalid or repeated task')
 }
 const previous=prior?{binding:prior.binding,retained:prior.closed?.retained??'',promoted:!!prior.closed?.promoted,
  nextGoal:prior.closed?.nextGoal??0,policy:prior.history.policy,suggested:prior.suggested,seen:prior.seen}:null
 const {policy,added}=campaign(85,{binding,incumbent,candidate,goal,tasks,prior:previous},262144)
 const history={scope:q.scope,policy,events:[],size:tasks.length,goal}
 const s=prior||{schema:1,revision:0,round:0,archive:[]}
 if(prior){
  const status=view(prior)
  s.archive.push({round:prior.round,record:q.token,candidate:prior.candidate,size:status.size,firstPass:status.firstPass,recovered:status.recovered,decision:prior.closed})
 }
 return Object.assign(s,{binding,round:s.round+1,previous:q.token,incumbent,candidate,history,
  tasks,seen:[...(s.seen??[]),...added],timings:[],recoveries:[],retryTimes:[],closed:null,suggested:policy})
}
function update(s,op,q){
 const current=phase(s),v=view(s,current)
 if(op==='close'){
  exact(q,'baseline scope token')
  const compare=q.baseline!==null
  // Preserve field order in the benchmark receipt. The agent checks the
  // complete roster before the existing paired comparison can run.
  const baseline=Array.isArray(q.baseline)?q.baseline.map(b=>b?.id??''):[]
  const event=campaign(87,{op,action:v.action,task:null,compare,expected:s.tasks.map(t=>t.id),baseline})
  s.suggested=current.suggested
  if(event.operation==='retain'){
   s.closed={permission:false,retained:s.incumbent,promoted:false,nextGoal:s.history.goal,reason:'no comparison',record:v.token}
   return
  }
  const cases=s.tasks.map((t,i)=>{
   const b=q.baseline[i]
   exact(b,'id input ms scope state version')
   const {id:_,...before}=b
   const after={version:s.candidate,state:s.history.events[i].state,ms:s.timings[i],input:t.input,scope:s.binding}
   return {...t,before,after}
  })
  s.closed=advance({history:s.history,comparison:{baseline:s.incumbent,candidate:s.candidate,scope:s.history.scope,cases}})
  return
 }
 exact(q,'id input ms scope state token')
 const event=campaign(87,{op,action:v.action,task:v.task,id:q.id,input:q.input,ms:Number.isFinite(q.ms)?q.ms:0})
 if(event.operation==='record'){
  s.history.events.push({case:q.id,policy:v.tactic.method,scope:s.binding,state:q.state})
  s.timings.push(q.ms)
 }else{
  s.recoveries.push({case:q.id,revision:current.revision,state:q.state})
  s.retryTimes.push(q.ms)
 }
}
export function improve(op,q,cwd=process.cwd()){
 need(q&&typeof q==='object','Missing request')
 const binding=checkScope(q.scope)
 const root=workspace(cwd)
 const home=journal(root,op==='begin')
 need(home,'No campaign for this scope')
 const file=home+'.improve-'+binding
 const last=process.env.FMP_OVERLAP_CHECKS
 process.env.FMP_OVERLAP_CHECKS='1'
 try{
  let s=load(file)
  if(s)need(s.binding===binding&&checkScope(s.history.scope)===binding,'Wrong campaign')
  if(op==='status'){exact(q,'scope');need(s,'No active campaign');return view(s)}
  need(q.token===(s?stamp(s):null),'Outdated evidence. Refresh status.')
  if(op==='begin')s=start(q,s,binding)
  else{need(s&&!s.closed,'No open campaign');update(s,op,q)}
  const checked=phase(s)
  commit(file,s.revision,s)
  return view(s,checked)
 }finally{
  if(last===undefined)delete process.env.FMP_OVERLAP_CHECKS
  else process.env.FMP_OVERLAP_CHECKS=last
 }
}
