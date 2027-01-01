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
export function improve(op,q,cwd=process.cwd()){
 need(q&&typeof q==='object','Missing request')
 const binding=checkScope(q.scope)
 const root=workspace(cwd)
 const home=journal(root,op==='begin')
 need(home,'No campaign for this scope')
 const file=home+'.improve-'+binding
 let s=load(file,true)
 const status=op==='status',bound=s?.binding===binding
 campaign(572,{binding,scope:bound?s.history.scope:undefined,present:!!s,bound,status,begin:op==='begin',
  shape:status&&!Array.isArray(q)&&Object.keys(q).join(' ')==='scope',current:!status&&q.token===(s?stamp(s):null),closed:!!s?.closed})
 if(status)return view(s)
 const prior=op==='begin'?s:{history:s.history,recoveries:s.recoveries,closed:s.closed,candidate:s.candidate,
  incumbent:s.incumbent,tasks:s.tasks,timings:op==='close'?s.timings:[]}
 const {fields,archive,event,retry,comparison}=campaign(497,{binding,op,request:q,prior},op==='begin'?5242880:1050624)
 s??={schema:1,revision:0,round:0,archive:[]}
 if(archive)s.archive.push(archive)
 if(event){s.history.events.push(event);s.timings.push(q.ms)}
 if(retry){s.recoveries.push(retry);s.retryTimes.push(q.ms)}
 if(comparison)fields.closed=advance({history:s.history,comparison})
 Object.assign(s,fields)
 const checked=phase(s)
 commit(file,s.revision,s)
 return view(s,checked)
}
