// Frank Sharpe · First Move Protocol · MIT
// Determine the next safe batch. A schedule never authorizes execution.
const need=(test,msg)=>{if(!test)throw Error(msg)}
const label=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(v)
export function validateQueue(queue){
  need(Array.isArray(queue)&&queue.length>0&&queue.length<=256,'Supply 1–256 jobs')
  const seen=new Set()
  for(const job of queue){
    need(job&&typeof job==='object'&&Object.keys(job).every(k=>['id','state','requires','resource'].includes(k)),'Invalid job fields')
    const {id,state,requires,resource}=job
    need(label(id)&&!seen.has(id)&&['done','open','hold','running'].includes(state),'Invalid job ID, duplicate or state')
    need(resource===undefined||label(resource),'Invalid resource')
    need(Array.isArray(requires)&&requires.length<=256&&new Set(requires).size===requires.length&&requires.every(label),'Invalid prerequisites')
    seen.add(id)
  }
  const byId=new Map(queue.map(j=>[j.id,j]))
  const complete=new Set(),stack=new Set()
  function visit(id){
    if(complete.has(id))return
    need(byId.has(id)&&!stack.has(id),'Missing dependency or cycle')
    stack.add(id)
    const job=byId.get(id)
    for(const dep of job.requires){
      visit(dep)
      if(['done','running'].includes(job.state))need(byId.get(dep).state==='done','Inconsistent predecessor state')
    }
    stack.delete(id);complete.add(id)
  }
  for(const id of seen)visit(id)
}
export function ready(queue){
  validateQueue(queue)
  const done=new Set(),busy=new Set(),selected=[]
  for(const job of queue){
    if(job.state==='done')done.add(job.id)
    if(job.state==='running'&&job.resource)busy.add(job.resource)
  }
  for(const {id,state,requires,resource} of queue){
    if(state!=='open'||busy.has(resource)||!requires.every(d=>done.has(d)))continue
    if(resource)busy.add(resource)
    selected.push(id)
  }
  return selected
}
// Separate checker with no calls to the planner. Check exact order and completeness.
export function verifyBatch(queue,batch){
  validateQueue(queue)
  if(!Array.isArray(batch)||batch.length>queue.length)return false
  const byId=new Map(queue.map(j=>[j.id,j]))
  const taken=queue.filter(j=>j.state==='running').map(j=>j.resource).filter(Boolean)
  let cursor=0
  for(const job of queue){
    if(job.state!=='open')continue
    if(job.requires.some(dep=>byId.get(dep).state!=='done'))continue
    if(job.resource&&taken.includes(job.resource))continue
    if(batch[cursor++]!==job.id)return false
    if(job.resource)taken.push(job.resource)
  }
  return cursor===batch.length
}
