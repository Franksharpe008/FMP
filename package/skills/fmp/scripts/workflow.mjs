// First Move Protocol · Frank Sharpe · MIT
// Plans are data. Only the host supplies executable functions, never a plan file.
import {assess,canReuse,digest,profile} from './engine.mjs'

function check(ok,message){if(!ok)throw Error(message)}
function text(v){return typeof v==='string'&&v.trim()&&v.length<=256}
function freezeJSON(v,depth=0) {
  check(depth<30,'Nested input too deep')
  if(v&&typeof v==='object'){
    const list=Array.isArray(v)
    check(list?Object.keys(v).length===v.length:Object.getPrototypeOf(v)===Object.prototype,'Plain JSON required')
    for(const child of list?v:Object.values(v)) freezeJSON(child,depth+1)
    return Object.freeze(v)
  }
  check(v===null||typeof v==='boolean'||typeof v==='string'||(Number.isFinite(v)&&!Object.is(v,-0)),'Plain JSON required')
  return v
}
function graph(spec,live=false){
  const {project,environment,steps}=spec
  check(text(project)&&text(environment),'Give a project and environment revision')
  check(Array.isArray(steps)&&steps.length>0&&steps.length<=128,'Give 1–128 ordered steps')
  const scope=[project,environment,profile(spec.profile)]
  const seen=new Map()
  return steps.map(s=>{
    const start=performance.now()
    const {id,version,depends=[],build,verify}=s
    check(text(id)&&text(version)&&!seen.has(id),'Give each step a unique ID and version')
    check(Array.isArray(depends)&&depends.every(x=>seen.has(x))&&new Set(depends).size===depends.length,'Dependencies must be unique earlier steps')
    if(live)check(typeof build==='function'&&typeof verify==='function','Supply trusted build and verify functions')
    const input=freezeJSON(typeof s.input==='object'&&s.input!==null?structuredClone(s.input):s.input)
    const parents=depends.map(k=>seen.get(k))
    const level=1+Math.max(0,...parents.map(p=>p.level))
    const safe=s.pure===true&&parents.every(p=>p.safe)
    const signature=JSON.stringify([scope,id,version,input,parents.map(p=>p.key)])
    const key=signature.length<=256?signature:digest(signature)
    const row={id,key,level,safe,input,depends:depends.slice(),build,verify,prepMs:performance.now()-start}
    seen.set(id,row)
    return row
  })
}
export function plan(current,previous){
  const old=new Map(previous?graph(previous).map(s=>[s.id,s]):[])
  return graph(current).map(({id,level,key,safe})=>{
    const prior=old.get(id)
    const unchanged=safe&&prior?.safe&&key===prior.key
    return {id,level,action:unchanged?'verify before reuse':'run',
      reason:!safe?'effect or unverified dependency':!prior?'new step':unchanged?'same inputs and dependencies':'changed scope, inputs or dependency'}
  })
}
export function createWorkflow({immutable=false}={}){
  // Immutable mode is an explicit contract for plain, read-only JSON outputs.
  const copyValue=immutable?value=>value:structuredClone
  let cache=new Map(),busy=false
  return async function run(spec){
    check(!busy,'Use separate workflows for concurrent sessions')
    busy=true
    try {
      const start=performance.now(),next=new Map(),outputs=new Map(),steps=[]
      for(const s of graph(spec,true)){
        const t=performance.now()
        const deps=Object.fromEntries(s.depends.map(id=>[id,outputs.get(id)]))
        if(immutable)Object.freeze(deps)
        const prior=cache.get(s.id)
        const match=prior?.key===s.key
        const overhead=()=>s.prepMs+performance.now()-t
        const allowed=cost=>cost>=0.05&&overhead()<cost*0.8
        let entry,action='built'
        if(s.safe&&match&&allowed(prior.cost)){
          const copy=copyValue(prior.value)
          const valid=await s.verify(copy,s.input,copyValue(deps))===true
          if(canReuse(s.safe,match,valid,prior.cost,overhead())){
            action='reused'
            entry=prior
          } else if(!valid) {
            // Invalidate dependents even if their own check is weaker.
            cache.clear()
          }
        }
        if(!entry){
          const before=performance.now()
          const value=await s.build(s.input,copyValue(deps))
          if(immutable)freezeJSON(value)
          const cost=performance.now()-before
          check(await s.verify(copyValue(value),s.input,copyValue(deps))===true,'Verification failed for '+s.id)
          entry={key:s.key,cost,value:copyValue(value)}
        }
        if(s.safe&&canReuse(true,true,true,entry.cost,s.prepMs))next.set(s.id,entry)
        outputs.set(s.id,copyValue(entry.value))
        steps.push({id:s.id,action,ms:overhead()})
      }
      cache=next
      return {outputs:Object.fromEntries(outputs),steps,ms:performance.now()-start}
    } finally {busy=false}
  }
}

// Decide once per batch using previously collected trials. Never execute a plan.
export function choosePath(scope,record){
  const stay=reason=>({path:'current',reason})
  if(!record)return stay('no evidence')
  const {trial}=record
  for(const k of ['environment','version','project']){
    if(!text(scope[k])||record[k]!==scope[k])return stay('scope changed')
  }
  if(!trial||!trial.fresh||!text(scope.id)||scope.id!==trial.id||profile(scope.profile)!==profile(trial.profile))
    return stay('missing fresh case or changed task')
  const card=assess(trial)
  if(!card.eligible||card.decision!=='speed improved'||!card.evidence.freshPassed)return stay(card.decision)
  const median=values=>{
    const a=values.slice().sort((a,b)=>a-b)
    return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2
  }
  for(const c of [...trial.cases,trial.fresh]){
    const b=c.runs.map(r=>r.beforeMs),a=c.runs.map(r=>r.afterMs)
    if(!c.runs.every(r=>r.beforeMs>0&&r.afterMs>0&&r.afterMs<=r.beforeMs*2)
        ||!canReuse(true,true,true,median(b),median(a)))return stay('insufficient savings on a case')
  }
  return {path:'candidate',reason:'verified speed improvement on every case'}
}
