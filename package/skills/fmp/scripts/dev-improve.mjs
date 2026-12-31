// Frank Sharpe · MIT. The trusted host runs the checks. Store results, never source or model output.
import {workspace,journal,load,commit,need,stamp,id} from './dev-workspace.mjs'
import {evolve} from './dev-evolve.mjs'
import {adapt,advance} from './dev-cycle.mjs'
const exact=(x,k)=>need(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(' ')===k,'Unexpected improvement input')
const digest=x=>need(typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),'Bind an exact input')
const duration=x=>need(Number.isFinite(x)&&x>0,'Expected elapsed milliseconds')
function view(s){
 const progress=evolve(s.history), next=adapt({history:s.history,recoveries:s.recoveries})
 const action=s.closed?'closed':next.action==='hold'?'hold':!progress.complete?'attempt':next.action
 const task=action==='attempt'?s.tasks[s.history.events.length]:action==='challenge'?s.tasks.find(v=>v.id===next.case):null
 const tactic=action==='attempt'?{method:progress.trial,...progress.recipe}:action==='challenge'?{method:next.method,guide:next.guide,format:next.format}:null
 return {token:stamp(s),action,task,tactic,permission:false,firstPass:progress.passed,recovered:next.recovered,required:progress.required,
  size:s.history.size,incumbent:s.incumbent,candidate:s.candidate,currentGoal:s.history.goal,decision:s.closed,round:s.round,
  previous:s.archive.at(-1)??null,remaining:next.remaining,scope:progress.scope,history:progress.revision}
}
function checkScope(scope){
 return evolve({scope,events:[],goal:55,size:1,policy:'context'}).scope
}
function start(q,prior,binding){
 exact(q,'candidate goal incumbent scope tasks token')
 id(q.candidate);id(q.incumbent)
 need(q.incumbent!==q.candidate&&Array.isArray(q.tasks)&&q.tasks.length>=4&&q.tasks.length<=1000,'Require distinct strategies and a bounded draw')
 let policy='context'
 if(prior){
  need(prior.closed&&prior.closed.retained===q.incumbent&&q.goal>=prior.closed.nextGoal,'Keep the incumbent and earned target')
  need(prior.binding===binding,'Scope changed')
  policy=prior.closed.promoted?prior.history.policy:prior.suggested
 }
 const used=new Set(prior?.seen??[]),ids=new Set(),inputs=new Set()
 for(const t of q.tasks){
  exact(t,'fresh id input');id(t.id);digest(t.input)
  need(typeof t.fresh==='boolean'&&!inputs.has(t.input)&&!ids.has(t.id),'Invalid or repeated task')
  need(!t.fresh||!used.has(t.input)&&!used.has(stamp(['id',t.id])),'A prior task cannot be counted as fresh')
  ids.add(t.id);inputs.add(t.input)
 }
 const fresh=q.tasks.filter(t=>t.fresh).length
 need(fresh>=2&&q.tasks.length-fresh>=2,'Include controls and fresh tasks')
 const history={scope:q.scope,policy,events:[],size:q.tasks.length,goal:q.goal}
 evolve(history)
 const s=prior||{schema:1,revision:0,round:0,archive:[]}
 if(prior){
  const status=view(prior)
  s.archive.push({round:prior.round,record:q.token,candidate:prior.candidate,size:status.size,firstPass:status.firstPass,recovered:status.recovered,decision:prior.closed})
 }
 for(const t of q.tasks){used.add(t.input);used.add(stamp(['id',t.id]))}
 return Object.assign(s,{binding,round:s.round+1,previous:q.token,incumbent:q.incumbent,candidate:q.candidate,history,
  tasks:q.tasks,seen:[...used],timings:[],recoveries:[],retryTimes:[],closed:null,suggested:policy})
}
function close(s,q){
 exact(q,'baseline scope token')
 const now=view(s)
 need(!s.closed,'Already closed')
 const p=evolve(s.history)
 const counts=new Map()
 for(const e of s.history.events)if(!['verified','interrupted','stale'].includes(e.state))counts.set(e.state,(counts.get(e.state)||0)+1)
 const reason=[...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]
 if(reason){
  const sample={...s.history,size:1,events:[]},initial=evolve(sample)
  sample.events.push({case:'pattern',scope:p.scope,state:reason,policy:initial.trial})
  s.suggested=evolve(sample).trial
 }
 if(q.baseline===null){
  s.closed={permission:false,retained:s.incumbent,promoted:false,nextGoal:s.history.goal,reason:'no comparison',record:now.token}
  return
 }
 need(now.action==='compare'&&Array.isArray(q.baseline)&&q.baseline.length===s.history.size,'Cannot promote without complete evidence')
 const cases=s.tasks.map((t,i)=>{
  const b=q.baseline[i]
  exact(b,'id input ms scope state version')
  need(t.id===b.id,'Benchmark order changed')
  const {id:_,...before}=b
  const after={version:s.candidate,state:s.history.events[i].state,ms:s.timings[i],input:t.input,scope:s.binding}
  return {...t,before,after}
 })
 s.closed=advance({history:s.history,comparison:{baseline:s.incumbent,candidate:s.candidate,scope:s.history.scope,cases}})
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
  else{
   need(s&&!s.closed,'No open campaign')
   const v=view(s)
   if(op==='close')close(s,q)
   else{
    exact(q,'id input ms scope state token')
    duration(q.ms)
    need(v.task&&q.id===v.task.id&&q.input===v.task.input,'Wrong, stale or unavailable task')
    if(op==='record'){
     need(v.action==='attempt','A recovery is never a first pass')
     s.history.events.push({case:q.id,policy:v.tactic.method,scope:binding,state:q.state})
     s.timings.push(q.ms)
    }else{
     need(op==='recover'&&v.action==='challenge','No recovery for this attempt')
     const c=adapt({history:s.history,recoveries:s.recoveries})
     s.recoveries.push({case:q.id,revision:c.revision,state:q.state})
     s.retryTimes.push(q.ms)
    }
   }
  }
  view(s)
  commit(file,s.revision,s)
  return view(s)
 }finally{
  if(last===undefined)delete process.env.FMP_OVERLAP_CHECKS
  else process.env.FMP_OVERLAP_CHECKS=last
 }
}
