// FMP · First Motion Protocol · Frank Sharpe · MIT
import core from './core.cjs'
import {choose,label,profile,validate} from './intent.mjs'
import {memoryPolicy as check} from './memory-port.mjs'
import {createHash} from 'node:crypto'
export const digest = data => createHash('sha256').update(data).digest('hex')
const need = (ok, msg) => { if (!ok) throw Error(msg) }
const view = (at,n) => new Int32Array(core.memory.buffer,at,n)
function block(values, run) {
  const n = values.length, bytes = Math.max(n*4,16)
  const p = core.blood_alloc(bytes,16) >>> 0
  need(p,'No memory for this evidence')
  try {
    view(p,n).set(values)
    return run(p,n)
  } finally { core.blood_free(p,bytes) }
}
function numbers() {
  const ids = new Map()
  return x => {
    if (!ids.has(x)) ids.set(x,ids.size+1)
    return ids.get(x)
  }
}
function key(v,depth=0) {
  need(depth<32,'Result nesting too deep')
  if (Array.isArray(v)) return '[' + v.map(x=>key(x,depth+1)).join(',') + ']'
  if (v && typeof v==='object')
    return '{' + Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+key(v[k],depth+1)).join(',')+'}'
  need(v===null || ['boolean','string'].includes(typeof v) || Number.isFinite(v),'Expected a JSON result')
  return JSON.stringify(v)
}
export {profile,validate}
export function assess(trial) {
  validate(trial)
  const {cases}=trial
  need(Array.isArray(cases)&&cases.length>=1&&cases.length<=256,'Expected 1–256 cases')
  const repeats=cases[0]?.runs?.length
  need(Number.isInteger(repeats)&&repeats>=1&&repeats<=32,'Expected 1–32 pairs per case')
  const encode=numbers(),rows=[],reserved=[]
  const micros=v=>{
    if(v==null)return 0
    need(Number.isFinite(v)&&v>0,'Invalid time')
    return v>100000?0:Math.round(v*1000)
  }
  function pack(c,out){
    const point={id:label(c.id),input:0}
    // Report a case identity failure before any later malformed sample.
    try{
      point.input=encode(key(c.input))
      if(!Array.isArray(c.runs)||c.runs.length!==repeats){
        need(out===reserved,'Unpaired runs')
        return point
      }
      const target=encode(key(c.expected))
      for(const r of c.runs)out.push(target,encode(key(r.before)),encode(key(r.after)),micros(r.beforeMs),micros(r.afterMs))
    }catch(e){if(!e?.message)throw e;point.error=e.message}
    return point
  }
  const base=Array.from(cases,c=>pack(c,rows))
  const fresh='fresh' in trial?pack(trial.fresh,reserved):undefined
  const result=block(rows,(p,n)=>block([0,0,0,0,0],(q,m)=>{
    const decision=core.verdict(p,n,cases.length,repeats,q,m)
    return check(107,{cases:base,repeats,decision,counts:Array.from(view(q,m)),fresh,reserved})
  }))
  return {id:trial.id,profile:trial.profile??'default',tags:trial.tags,lesson:trial.lesson,
    ...result,approval:digest(key(trial)).slice(0,16)}
}
export function select(prompt,cards=[],model='default') {
  return choose('select',prompt,cards,model)[0]??null
}
export function brief(card) {
  return check(106,{mode:'brief',withLesson:!!card}).join(card?(JSON.stringify(card.lesson)??''):'')
}

export function creativeReview(openAxes, matchingAxes, repeated, fits) {
  const code=core.creative_review(openAxes,matchingAxes,+repeated,fits===true?1:fits===false?0:-1)
  return ['clear','revise','review'][code]??'review'
}

// Each revision gets its own word dictionary. The only durable cache is the
// caller's pair of immutable points, never numeric IDs or WebAssembly views.
export function creativePairs(){
  const id=numbers(), encoded=new Map()
  function pack(point){
    if(encoded.has(point))return encoded.get(point)
    const words=point.fields.map(set=>set.size)
    for(const field of point.fields)words.push(...Array.from(field,id).sort((x,y)=>x-y))
    for(const word of point.text)words.push(id(word))
    encoded.set(point,words)
    return words
  }
  return (a,b)=>block(pack(a),(p,n)=>block(pack(b),(q,m)=>{
    const result=core.creative_pair(p,n,q,m)
    need(result>=0,'Invalid comparison data')
    return result
  }))
}

// Marshal validated records without losing the distinction between "01" and "1".
export function recordIndex({expected,returned}){
  const ids=new Map(), labels=[], run=numbers(), value=numbers()
  const rows=new Int32Array(4*(expected.length+returned.length))
  let offset=0
  for(const list of [expected,returned])for(const row of list){
    let id=ids.get(row.id)
    if(id===undefined){
      id=labels.push(row.id)
      ids.set(row.id,id)
    }
    rows[offset++]=id
    rows[offset++]=run(row.run)
    rows[offset++]=value(row.value)
    rows[offset++]=row.keep===true?1:0
  }
  return block(rows,(p,n)=>block(new Int32Array(ids.size),(q,m)=>{
    need(core.batch_index(p,n,expected.length,q,m)===0,'Invalid record index')
    const flags=view(q,m), found=[]
    const issue=['missing','stale','protected','wrong','duplicate','unexpected']
    for(let i=0;i<m;i++){
      const bits=flags[i]
      if(bits)for(let k=0;k<issue.length;k++)if(bits&(1<<k))found.push([issue[k],labels[i]])
    }
    return found
  }))
}

export function studioGate(status,passed,required,failures,uncertain){
  const match=status==='revise'?1:status==='no overlap flagged'?0:2
  return ['ready for human review','revise','needs evidence'][core.studio_gate(match,passed,required,failures,uncertain)]??'needs evidence'
}

export const stableJSON=value=>key(value)

export function canReuse(pure,matching,verified,buildMs,overheadMs){
  if(![buildMs,overheadMs].every(x=>Number.isFinite(x)&&x>=0&&x<=1e6))return false
  return core.reuse(+(pure===true),+(matching===true),+(verified===true),
    Math.round(buildMs*1000),Math.ceil(overheadMs*1000))===1
}

// The host supplies observed tool results. Generated claims never count as events.
export function completion({attempt,tool,inputDigest},event,answerOK){
  need([attempt,tool].every(s=>typeof s==='string'&&s.trim())&&typeof inputDigest==='string'&&/^[\da-f]{64}$/.test(inputDigest),'Missing attempt, tool or input digest')
  const code=core.evidence_gate(+(event?.tool===tool),+(event?.attempt===attempt),
    +(event?.inputDigest===inputDigest),+(event?.status==='completed'),+(answerOK===true))
  return {accepted:code===0,reason:['verified','missing tool event','different attempt','input changed','tool failed','answer failed'][code]??'invalid evidence'}
}

// Exact comparisons only. Refuse incomplete rows, including numeric identifiers.
export function restartFlags(rows){
  need(Array.isArray(rows)&&rows.length>0&&rows.length<=50000,'Supply 1–50000 restart rows')
  const encode=numbers()
  return Array.from(rows,row=>{
    need(Array.isArray(row)&&row.length===4&&Array.from(row).every(x=>typeof x==='string'&&x.trim()&&x.length<=512),'Each restart row requires four string identifiers')
    const status=core.restart_diff(encode(row[0]),encode(row[1]),encode(row[2]),encode(row[3]))
    need(status===0||status===1,'Invalid observation')
    return status===1
  })
}

// Round against the candidate at sub-microsecond boundaries. Longer durations
// are conservatively scaled for the bounded Blood comparison.
export function pairedGain(beforeOK,afterOK,beforeMs,afterMs){
  if(![beforeMs,afterMs].every(x=>Number.isFinite(x)&&x>=0.001&&x<=86400000))return -4
  const scale=Math.min(1000,99999999/Math.max(beforeMs,afterMs))
  return core.gain(+(beforeOK===true),+(afterOK===true),Math.floor(beforeMs*scale),Math.ceil(afterMs*scale))
}

export const liveAction=(same,audit,current,age)=>core.live_action(+same,+audit,+current,age)

// These values describe verified checks only. No result grants action authority.
export function handoffGate(current,complete,human){
 const bit=v=>v===true?1:v===false?0:-1
 const code=core.handoff_gate(bit(current),bit(complete),bit(human))
 return ['reject','resolve','human_review','accept_check'][code]??'reject'
}
// Bridge the validated data without moving the search or budget into the host.
export function planShift(records,slots,count,limit){
 need(Number.isInteger(count)&&count>=1&&count<=16,'Review job count')
 return block(records,(p,n)=>block(slots,(q,m)=>block(new Int32Array(count),(out,size)=>{
  const result=core.shift_plan(p,n,q,m,out,size,limit)
  need(result!==-2,'Search incomplete. Hold for review.')
  need(result===0||result===1,'Invalid Blood scheduling input')
  return result?Array.from(view(out,size)):'HOLD'
 })))
}
export function checkShift(task,starts){
 const {jobs,closed}=task
 if(!Array.isArray(starts)||starts.length!==jobs.length||!Array.from(starts).every(t=>Number.isSafeInteger(t)&&t>=0&&t<64))return false
 const rows=[],edges=[]
 const flags=rs=>Array.from('ABC',m=>+rs.includes(m))
 for(const [i,[rs,lo,end,length,depends]] of jobs.entries()){
  rows.push(starts[i],length,lo,end,...flags(rs))
  for(const parent of depends)edges.push(starts[parent]+jobs[parent][3],starts[i])
 }
 for(const m of 'ABC')for(const t of new Set(closed[m]))rows.push(t,1,0,64,...flags(m))
 if(!rows.concat(edges).every(v=>Number.isSafeInteger(v)&&v>=0&&v<=64))return false
 return block(rows,(p,n)=>block(edges,(q,m)=>core.shift_check(p,n,q,m)===1))
}

// Typed buffers are copied out before the shared allocator reclaims them.
export function planShop({n,m,d,machine,bound},order){
  const refine=order!==undefined
  need(Number.isInteger(n)&&n>=1&&n<=64&&Number.isInteger(m)&&m>=1&&m<=32&&n*m<=1024,'Invalid shop shape')
  return block(d,(p,a)=>block(machine,(q,b)=>block(new Int32Array(n*m+Number(refine)),(out,len)=>{
    const span=refine?block(order,(r,c)=>core.shop_refine(n,m,p,a,q,b,r,c,bound,out,len)):
      core.shop_seed(n,m,p,a,q,b,bound,out,len)
    need(span>=0,span===-1&&refine?'Cyclic schedule':'Invalid shop input')
    const t=view(out,n*m).slice()
    return refine?{span,t,replayed:view(out,len)[n*m]}:{span,t}
  })))
}
export function shopSpan(rows){
  need(Array.isArray(rows) && rows.length<=4096 && rows.every(x=>Number.isInteger(x)&&x>=0&&x<=1000100000),'Invalid operation evidence')
  return block(rows,(p,n)=>core.shop_check(p,n))
}

export function readinessCode(row){
  need(Array.isArray(row)&&row.length===14&&Array.from(row).every(x=>Number.isInteger(x)&&x>=0&&x<=2147483647),'Invalid readiness facts')
  const result=block(row,(p,n)=>core.readiness(p,n))
  need(result>=0&&result<=9,'Blood rejected the evidence')
  return result
}

// One bounded call into the compiled Blood task checker. No permissive fallback.
export function taskEvidence(row){
  need(Array.isArray(row)&&row.length===16&&Array.from(row).every(v=>Number.isInteger(v)&&v>=0&&v<=2147483647),'Invalid task evidence')
  const n=block(row,(p,l)=>core.task_evidence(p,l))
  const reason=['','missing evidence','self review','test sequence','file evidence','confirmation','dependency'][n]
  if(n===9)return 'checked'
  need(reason,'Blood refused task evidence')
  return reason
}
