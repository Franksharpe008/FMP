// First Move Protocol · Frank Sharpe · MIT
// Plans are data. Only the host supplies executable functions, never a plan file.
import {advise} from './advisor.mjs'
import {measuredPath} from './refine.mjs'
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
  const started=performance.now(),names=new Map(),keys=[]
  const label=x=>{if(!names.has(x))names.set(x,names.size+1);return names.get(x)}
  const facts=steps.map(s=>{
    const {id,version,depends=[],pure,build,verify}=s??{}
    return {id:text(id)&&text(version)?label(id):0,pure:pure===true,
      depends:Array.isArray(depends)&&depends.length<128?Array.from(depends,label):[0],
      callable:!live||typeof build==='function'&&typeof verify==='function'}
  })
  const layout=advise(135,JSON.stringify(facts),65536)
  const share=(performance.now()-started)/steps.length
  return steps.map((s,i)=>{
    const start=performance.now()
    const {id,version,depends=[],build,verify}=s
    const {parents,level,safe,error}=layout[i]
    check(!error,error)
    const input=freezeJSON(typeof s.input==='object'&&s.input!==null?structuredClone(s.input):s.input)
    const signature=JSON.stringify([scope,id,version,input,parents.map(j=>keys[j])])
    const key=signature.length<=256?signature:digest(signature)
    keys.push(key)
    return {id,key,level,safe,input,depends:depends.slice(),build,verify,prepMs:share+performance.now()-start}
  })
}
export function plan(current,previous){
  const old=new Map(previous?graph(previous).map(s=>[s.id,s]):[])
  const rows=graph(current)
  const facts=rows.map(({id,key,safe})=>({safe,prior:old.get(id)?.safe,same:old.get(id)?.key===key}))
  const advice=advise(136,JSON.stringify(facts),32768)
  return rows.map(({id,level},i)=>({id,level,...advice[i]}))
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
  const t=record?.trial
  const same=!!record&&['environment','version','project'].every(k=>text(scope[k])&&scope[k]===record[k])
  const card=same&&t?.fresh&&text(scope.id)&&scope.id===t.id&&profile(scope.profile)===profile(t.profile)?assess(t):null
  const route=measured=>advise(141,JSON.stringify({record:!!record,same,eligible:card?.eligible,decision:card?.decision,fresh:card?.evidence.freshPassed,measured}))
  const hold=route()
  if(hold)return hold
  const samples=k=>[...t.cases,t.fresh].map(c=>c.runs.map(r=>r[k]??0))
  return route(measuredPath({times:samples('afterMs'),paired:samples('beforeMs')}).kept)
}
