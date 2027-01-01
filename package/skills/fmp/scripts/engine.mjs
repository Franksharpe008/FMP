// FMP · First Motion Protocol · Frank Sharpe · MIT
import core from './core.cjs'
import {shopCall,need} from './advisor.mjs'
import batchChecks from './batch.cjs'
import {choose,label,profile,validate} from './intent.mjs'
import {memoryPolicy as check} from './memory-port.mjs'
import {createHash} from 'node:crypto'
export const digest = data => createHash('sha256').update(data).digest('hex')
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
// Do not let Wasm coerce a string, boolean or null into a measurement.
const clock=v=>typeof v==='number'?v:NaN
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
    const n=core.sample_ms(clock(v))
    need(n>=0,'Invalid time')
    return n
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

function decision(gate,code){
  let text='',unit
  while((unit=core.decision_char(gate,code,text.length)))text+=String.fromCharCode(unit)
  return text
}
const bit=v=>v===true?1:v===false?0:-1
export function creativeReview(openAxes, matchingAxes, repeated, fits) {
  return decision(1,core.creative_review(openAxes,matchingAxes,+repeated,bit(fits)))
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

// Keep the public index in first-seen ID order, before report sorting.
export function recordIndex(batch){
  return batchChecks.indexed(batch,false)
}

export function studioGate(status,passed,required,failures,uncertain){
  const match=status==='revise'?1:status==='no overlap flagged'?0:2
  return decision(2,core.studio_gate(match,passed,required,failures,uncertain))
}

export const stableJSON=value=>key(value)

export function canReuse(pure,matching,verified,buildMs,overheadMs){
  return core.reuse_ms(pure===true,matching===true,verified===true,clock(buildMs),clock(overheadMs))===1
}

// The host supplies observed tool results. Generated claims never count as events.
export function completion({attempt,tool,inputDigest},event,answerOK){
  need([attempt,tool].every(s=>typeof s==='string'&&s.trim())&&typeof inputDigest==='string'&&/^[\da-f]{64}$/.test(inputDigest),'Missing attempt, tool or input digest')
  const code=core.evidence_gate(+(event?.tool===tool),+(event?.attempt===attempt),
    +(event?.inputDigest===inputDigest),+(event?.status==='completed'),+(answerOK===true))
  return {accepted:code===0,reason:decision(3,code)}
}

// Exact comparisons only. Refuse incomplete rows, including numeric identifiers.
export function restartFlags(rows){
  need(Array.isArray(rows)&&rows.length>0&&rows.length<=50000,'Supply 1–50000 restart rows')
  const id=numbers(),data=new Int32Array(5*rows.length)
  let at=0
  pack: for(const row of rows){
    if(!Array.isArray(row)||row.length!==4)break
    const width=at++
    for(let i=0;i<4;i++){
      const x=row[i]
      if(typeof x!=='string'||!x.trim())break pack
      data[width]=Math.max(data[width],x.length)
      data[at++]=id(x)
    }
  }
  return block(data,(p,n)=>{
    const count=core.restart_rows(p,n)
    need(count>0,'Each restart row requires four string identifiers')
    return Array.from(view(p,count),Boolean)
  })
}

export function pairedGain(beforeOK,afterOK,beforeMs,afterMs){
  return core.gain_ms(beforeOK===true,afterOK===true,clock(beforeMs),clock(afterMs))
}

export const liveAction=(same,audit,current,age)=>core.live_action(+same,+audit,+current,age)

// These values describe verified checks only. No result grants action authority.
export function handoffGate(current,complete,human){
 return decision(4,core.handoff_gate(bit(current),bit(complete),bit(human)))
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
// Zero and -0 denote the same slot. Reject non-data objects before a
// custom serialization can substitute a different schedule.
export function shiftWire(input){
  try{
    const text=JSON.stringify(input,function(key,v){
      if(v!==this[key]||!['object','string','number','boolean'].includes(typeof v)
        ||(v&&typeof v==='object'&&!Array.isArray(v)&&![Object.prototype,null].includes(Object.getPrototypeOf(v))))throw Error()
      return v
    })
    if(text.length<=16384)return text
  }catch{}
  return ''
}
export function checkShift(task,starts){
  const text=shiftWire({task,starts})
  return !!text&&shopCall(12,text)===true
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

function facts(row,size,error,check){
  need(Array.isArray(row)&&row.length===size&&Array.from(row).every(x=>Number.isInteger(x)&&x>=0&&x<=2147483647),error)
  return block(row,check)
}

export function readinessCode(row){
  const result=facts(row,14,'Invalid readiness facts',core.readiness)
  need(result>=0&&result<=9,'Blood rejected the evidence')
  return result
}

// One bounded call into the compiled Blood task checker. No permissive fallback.
export function taskEvidence(row){
  const reason=decision(5,facts(row,16,'Invalid task evidence',core.task_evidence))
  need(reason,'Blood refused task evidence')
  return reason
}
