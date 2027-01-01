// First Motion Protocol · Frank Sharpe · MIT. Only the host can commit a campaign revision.
import {workspace,journal,load,commit,need,stamp} from './dev-workspace.mjs'
import {bindTrial} from './dev-evolve.mjs'
import {campaign,phase,advance} from './dev-cycle.mjs'
const checkScope=scope=>bindTrial({scope}).scope
const snapshot=(s,current)=>({current,tasks:s.tasks,position:s.history.events.length,
 incumbent:s.incumbent,candidate:s.candidate,goal:s.history.goal})
function view(s,current=phase(s)){
 return campaign(155,{token:stamp(s),state:snapshot(s,current),decision:s.closed,round:s.round,previous:s.archive.at(-1)??null})
}
function start(request,prior,binding){
 const {fields}=campaign(156,{binding,request,prior},524288)
 const s=prior||{schema:1,revision:0,round:0,archive:[]}
 if(prior){
  const {progress,next}=phase(prior)
  s.archive.push({round:prior.round,record:request.token,candidate:prior.candidate,size:prior.history.size,
   firstPass:progress.passed,recovered:next.recovered,decision:prior.closed})
  fields.seen=[...s.seen,...fields.seen]
 }
 return Object.assign(s,fields)
}
function update(s,op,request){
 const current=phase(s),state=snapshot(s,current)
 const comparison=op==='close'&&request.baseline!==null?{states:s.history.events.map(e=>e.state),timings:s.timings}:{}
 const {operation,entry,cases}=campaign(157,{op,state,request,...comparison},1048576)
 if(operation==='record'){
  s.history.events.push(entry)
  s.timings.push(request.ms)
 }else if(operation==='recover'){
  s.recoveries.push(entry)
  s.retryTimes.push(request.ms)
 }else{
  s.suggested=current.suggested
  s.closed=operation==='retain'?entry:advance({history:s.history,comparison:{baseline:s.incumbent,candidate:s.candidate,scope:s.history.scope,cases}})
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
  if(op==='status'){need(!Array.isArray(q)&&Object.keys(q).join(' ')==='scope','Unexpected improvement input');need(s,'No active campaign');return view(s)}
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
