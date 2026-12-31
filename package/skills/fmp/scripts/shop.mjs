// FMP · Frank Sharpe · MIT
// Classical job shop only. Never emit an authorization to start machinery.
import {digest,shopSpan} from './engine.mjs'
import {isDeepStrictEqual} from 'node:util'
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join('|')===keys
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
function parse(request){
  need(exact(request,'id|jobs|proposal|protocol|revision')&&request.protocol==='fmp/shop/1','Unsupported shop request')
  const {id,revision,jobs}=request
  need(typeof id==='string'&&/^[A-Za-z0-9._:-]{1,80}$/.test(id)&&int(revision,2147483647),'Missing job identity or revision')
  need(Array.isArray(jobs)&&jobs.length>0&&jobs.length<=64&&Array.isArray(jobs[0]),'Expected 1 to 64 jobs')
  const n=jobs.length,m=jobs[0].length,N=n*m
  need(m>=1&&m<=32&&N<=1024,'Use up to 32 machines and 1024 operations')
  const d=new Int32Array(N),machine=new Int32Array(N),loads=new Int32Array(m),work=new Int32Array(n)
  for(let j=0;j<n;j++){
    const row=jobs[j], seen=new Set()
    need(Array.isArray(row)&&row.length===m,'Incomplete route')
    for(let k=0;k<m;k++){
      const op=row[k],u=j*m+k
      need(Array.isArray(op)&&op.length===2&&int(op[0],m-1)&&!seen.has(op[0])&&int(op[1],100000),'Invalid route or duration')
      seen.add(op[0]);machine[u]=op[0];d[u]=op[1];loads[op[0]]+=op[1];work[j]+=op[1]
    }
  }
  return {n,m,N,d,machine,work,bound:Math.max(...loads,...work)}
}
function flatten(s,p){
  need(Array.isArray(p)&&p.length===s.n,'Invalid schedule')
  const times=new Int32Array(s.N)
  for(let j=0;j<s.n;j++){
    need(Array.isArray(p[j])&&p[j].length===s.m,'Missing operation')
    for(let k=0;k<s.m;k++){
      need(int(p[j][k],1000000000),'Invalid start time')
      times[j*s.m+k]=p[j][k]
    }
  }
  return times
}
const nest=(s,a)=>Array.from({length:s.n},(_,j)=>Array.from(a.subarray(s.m*j,s.m*(j+1))))
function queues({N,m,machine,d},t){
  const q=Array.from({length:m},()=>[])
  for(let i=0;i<N;i++)q[machine[i]].push(i)
  for(const r of q)r.sort((a,b)=>t[a]-t[b]||d[a]-d[b]||a-b)
  return q
}
function audit(s,t){
  const rows=[]
  for(const queue of queues(s,t)){
    let end=0
    for(const u of queue){
      rows.push(t[u],s.d[u],u%s.m?t[u-1]+s.d[u-1]:0,end)
      end=t[u]+s.d[u]
    }
  }
  const span=shopSpan(rows)
  need(span>=s.bound,'Unsafe schedule. Check the job sequence and machine conflicts.')
  return span
}

// Generate active schedules by resolving a conflict on the earliest finishing machine.
function dispatch({n,m,N,d,machine,work},rule,reverse){
  const left=work.slice(),next=new Int32Array(n),job=new Int32Array(n),busy=new Int32Array(m)
  const t=new Int32Array(N),available=new Int32Array(n),op=new Int32Array(n)
  for(let step=0;step<N;step++){
    let pivot=-1,at=Infinity
    for(let j=0;j<n;j++)if(next[j]!==m){
      const u=op[j]=j*m+(reverse?m-1-next[j]:next[j])
      const time=available[j]=Math.max(job[j],busy[machine[u]])
      if(time+d[u]<at){pivot=j;at=time+d[u]}
    }
    const r=machine[op[pivot]]
    let best=-Infinity,pick=pivot
    for(let j=0;j<n;j++)if(next[j]!==m&&machine[op[j]]===r&&(available[j]<at||j===pivot)){
      const priority=rule===0?left[j]:rule===1?-next[j]*2000000+left[j]:rule===2?-d[op[j]]:left[j]-d[op[j]]-available[j]
      if(priority>best){pick=j;best=priority}
    }
    const u=op[pick];t[u]=available[pick]
    job[pick]=busy[r]=t[u]+d[u];next[pick]++;left[pick]-=d[u]
  }
  const span=Math.max(...job)
  if(reverse)for(let u=0;u<N;u++)t[u]=span-t[u]-d[u]
  return {span,t}
}

// For a fixed machine order, longest paths give the earliest executable starts.
// Try adjacent swaps on critical blocks. Discard cycles and all non-improvements.
function improve(s,initial,prior=s){
  const {N,m,d}=s, lines=queues(prior,initial)
  const prev=new Int32Array(N),succ=new Int32Array(N),ready=new Int32Array(N),deg=new Int32Array(N)
  const t=new Int32Array(N),parent=new Int32Array(N)
  function evaluate(){
    let count=0,span=0,last=-1
    for(const q of lines)for(let i=0;i<q.length;i++){
      const u=q[i];prev[u]=q[i-1]??-1;succ[u]=q[i+1]??-1
      deg[u]=Number(i>0)+Number(u%m!==0)
      if(!deg[u])ready[count++]=u
    }
    for(let a=0;a<count;a++){
      const u=ready[a],j=u%m?u-1:-1,p=prev[u]
      const ej=j<0?0:t[j]+d[j],ep=p<0?0:t[p]+d[p]
      t[u]=Math.max(ej,ep);parent[u]=ep>=ej&&p>=0?p:j
      if(t[u]+d[u]>=span){span=t[u]+d[u];last=u}
      if((u+1)%m!==0&&--deg[u+1]===0)ready[count++]=u+1
      if(succ[u]>=0&&--deg[succ[u]]===0)ready[count++]=succ[u]
    }
    return count===N?{span,last}:null
  }
  let winner=null,replayed=null
  for(let round=0;round<=6;round++){
    const current=evaluate()
    need(current,'Cyclic schedule')
    replayed??=current.span
    winner={span:current.span,t:t.slice(),replayed}
    if(round===6||current.span===s.bound)break
    const moves=[]
    for(let u=current.last;u!==-1&&moves.length<32;u=parent[u]){
      const p=parent[u]
      if(p>=0&&p===prev[u]){
        const q=lines[s.machine[u]]
        moves.push([q,q.indexOf(p)])
      }
    }
    let choice=null,best=current.span
    for(const [q,i] of moves){
      const a=q[i],b=q[i+1];q[i]=b;q[i+1]=a
      const alt=evaluate()
      q[i]=a;q[i+1]=b
      if(alt&&alt.span<best){choice=[q,i];best=alt.span}
    }
    if(!choice)break
    const [q,i]=choice,a=q[i];q[i]=q[i+1];q[i+1]=a
  }
  return winner
}
export function shop(request){
  const s=parse(request),{id,revision,jobs,proposal}=request
  let best=null,source='generated',original=null
  if(proposal!==null){
    const t=flatten(s,proposal)
    original=audit(s,t);best={span:original,t};source='preserved'
    if(original>s.bound){
      const alt=improve(s,t)
      if(alt.span<original){best=alt;source='refined'}
    }
  }
  if(!best||best.span>s.bound){
    let seed=dispatch(s,0,false)
    for(let i=1;i<8&&seed.span>s.bound;i++){
      const alt=dispatch(s,i>>1,Boolean(i%2))
      if(alt.span<seed.span)seed=alt
    }
    const alt=improve(s,seed.t)
    if(!best||alt.span<best.span){best=alt;source=original===null?'generated':'replaced'}
  }
  const span=audit(s,best.t)
  need(span===best.span&&(original===null||span<=original),'Unverified plan')
  return {protocol:'fmp/shop/1',id,revision,requestDigest:digest(JSON.stringify([id,revision,jobs,proposal])),
    source,plan:nest(s,best.t),span,original,lowerBound:s.bound,provedOptimal:span===s.bound,permission:false}
}
export function verifyShop(input){
  need(exact(input,'receipt|request'),'Receiver needs its current request and a receipt')
  const expected=shop(input.request)
  need(isDeepStrictEqual(expected,input.receipt),'Stale or changed schedule')
  return {verified:true,requestDigest:expected.requestDigest,span:expected.span,permission:false}
}

// A trusted host supplies the complete previous plan and the current revision.
// The baseline is checked for feasibility before deriving any reusable order.
// Operation rows are stable identities. Never move work already in progress.
export function reviseShop(request){
  need(exact(request,'baseline|id|jobs|protocol|revision|started')&&request.protocol==='fmp/shop-revision/1'&&request.started===false,'Only pre-start changes are supported')
  const {id,revision,jobs,baseline}=request
  need(exact(baseline,'id|jobs|plan|revision')&&baseline.id===id,'Missing same-job baseline')
  const current=parse({protocol:'fmp/shop/1',id,revision,jobs,proposal:null})
  const prior=parse({protocol:'fmp/shop/1',id,revision:baseline.revision,jobs:baseline.jobs,proposal:null})
  need(revision>baseline.revision,'Stale assignment')
  need(current.m===prior.m&&current.n===prior.n&&current.machine.every((r,i)=>r===prior.machine[i]),'Routes changed. Request a new plan.')
  const previous=flatten(prior,baseline.plan)
  const oldSpan=audit(prior,previous)
  const result=improve(current,previous,prior)
  const span=audit(current,result.t)
  need(span===result.span&&span<=result.replayed,'Revised plan failed verification')
  const requestDigest=digest(JSON.stringify([request.protocol,id,revision,jobs,baseline.revision,baseline.jobs,baseline.plan]))
  return {protocol:request.protocol,id,revision,requestDigest,previousSpan:oldSpan,retimedSpan:result.replayed,
    span,plan:nest(current,result.t),lowerBound:current.bound,provedOptimal:span===current.bound,
    source:span<result.replayed?'refined':'retimed',permission:false}
}
export function verifyRevision(input){
  need(exact(input,'receipt|request'),'Receiver needs the current revision and its receipt')
  const expected=reviseShop(input.request)
  need(isDeepStrictEqual(expected,input.receipt),'Stale or changed revision')
  return {verified:true,requestDigest:expected.requestDigest,span:expected.span,permission:false}
}

// Compare a verified revision with a full replan and, when provided, a current
// outside alternative. The existing valid alternative wins ties. Cost is additive.
export function reviewShop(input){
  need(exact(input,'alternative|request'),'Supply a revision and an explicit alternative or null')
  const {request,alternative}=input
  const revised=reviseShop(request)
  const {id,jobs,revision}=request
  const fresh=shop({protocol:'fmp/shop/1',id,jobs,revision,proposal:null})
  const candidates=[{source:'revision',plan:revised.plan,span:revised.span},{source:'new-plan',plan:fresh.plan,span:fresh.span}]
  if(alternative!==null){
    const s=parse({protocol:'fmp/shop/1',id,jobs,revision,proposal:alternative})
    const t=flatten(s,alternative)
    const span=audit(s,t)
    candidates.unshift({source:'alternative',span,plan:nest(s,t)})
    if(span>s.bound){
      const alt=improve(s,t)
      if(alt.span<span){
        need(audit(s,alt.t)===alt.span,'Unverified improvement')
        candidates.push({source:'refined-alternative',span:alt.span,plan:nest(s,alt.t)})
      }
    }
  }
  const best=candidates.reduce((a,b)=>a.span<=b.span?a:b)
  const comparisons=Object.fromEntries(candidates.map(x=>[x.source,x.span]))
  return {protocol:'fmp/shop-review/1',id,revision,requestDigest:digest(JSON.stringify([revised.requestDigest,alternative])),
    retimedSpan:revised.retimedSpan,comparisons,...best,lowerBound:revised.lowerBound,
    provedOptimal:best.span===revised.lowerBound,permission:false}
}
export function verifyReview(input){
  need(exact(input,'receipt|request'),'Receiver needs both the current review input and receipt')
  const expected=reviewShop(input.request)
  need(isDeepStrictEqual(expected,input.receipt),'Stale or changed comparison')
  return {verified:true,requestDigest:expected.requestDigest,span:expected.span,permission:false}
}
