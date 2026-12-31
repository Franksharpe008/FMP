// First Move Protocol · Frank Sharpe · MIT
import {digest,stableJSON,profile,studioGate} from './engine.mjs'
import {originality} from './creative.mjs'
const need=(x,msg)=>{if(!x)throw Error(msg)}
const id=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9_-]{0,59}$/i.test(x)
const note=x=>typeof x==='string'&&x.trim().length>0&&x.length<=1000
const kinds=['content','experience','fresh']
export function studio(plan,observations=[]){
  const {project,attempt,checks,environment,directions}=plan
  need(id(project)&&id(attempt)&&note(environment),'Specify a project, unique attempt and environment')
  const scope=profile(plan.profile)
  need(Array.isArray(checks)&&checks.length>=3&&checks.length<=20,'Define 3–20 checks')
  const rules=new Map()
  for(const c of checks){
    need(c&&id(c.id)&&!rules.has(c.id)&&note(c.criterion)&&kinds.includes(c.kind),'Invalid or duplicate check')
    rules.set(c.id,c)
  }
  need(kinds.every(k=>checks.some(c=>c.kind===k)),'Require content, experience and fresh checks')
  const screen=originality(plan)
  const contract=digest(stableJSON({project,attempt,scope,environment,checks,brief:plan.brief,
    locked:plan.locked??[],required:plan.required??{},references:plan.references??[]}))
  const jobs=new Map(),results=new Map()
  for(const d of directions){
    need(note(d.revision),'Give each direction an artifact revision or digest')
    const revision=digest(stableJSON([contract,d]))
    for(const c of checks){
      const job=digest(stableJSON([revision,c.id]))
      jobs.set(job,{job,direction:d.id,check:c.id})
    }
  }
  need(Array.isArray(observations)&&observations.length<=jobs.size*2+100,'Expected a bounded array of observations')
  let stale=0
  for(const o of observations){
    need(o&&typeof o.job==='string'&&/^[a-f0-9]{64}$/.test(o.job)&&['pass','fail','unknown'].includes(o.result)&&
      note(o.observation),'Each observation needs a valid job digest, result and concise evidence')
    if(!jobs.has(o.job)){stale++;continue}
    need(!results.has(o.job),'Duplicate observation. Start another attempt for retries')
    results.set(o.job,o)
  }
  const rows=screen.rows.map(row=>{
    const missing=[],failed=[],passed=[]
    for(const j of jobs.values()){
      if(j.direction!==row.id)continue
      const o=results.get(j.job)
      if(!o||o.result==='unknown')missing.push(j.check)
      else if(o.result==='fail')failed.push(j.check)
      else passed.push(j.check)
    }
    const status=studioGate(row.status,passed.length,rules.size,failed.length,missing.length)
    return {id:row.id,status,passed,missing,failed,originality:row.status,issues:row.issues,reasons:row.reasons}
  })
  return {project,attempt,profile:scope,contract,stale,rows,jobs:[...jobs.values()],
    limit:'Observations are supplied by the reviewer. A ready result still needs a person to assess creative quality.'}
}
