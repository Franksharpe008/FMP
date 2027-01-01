// FMP · First Motion Protocol · Frank Sharpe · MIT
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const core = new WebAssembly.Instance(new WebAssembly.Module(
  readFileSync(new URL('./engine.wasm', import.meta.url)))).exports
core.__wasm_call_ctors?.()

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
const slug = x => typeof x==='string' && /^[a-z0-9][a-z0-9_.:-]{0,63}$/i.test(x)
export function profile(x='default'){
  need(slug(x),'Use a short model profile without spaces')
  return x
}
const tokens = s => [...new Set(s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[])]
// Treat a simple plural and singular as one piece of evidence.
function concept(x) {
  if (/^[a-z]{3,}s$/.test(x) && !/(ss|is|us)$/.test(x))return x.slice(0,-1)
  return x
}
const concepts=xs=>[...new Set(xs.map(concept))]
export function validate(c) {
  need(c && slug(c.id),'Invalid lesson ID')
  profile(c.profile)
  need(typeof c.lesson==='string' && c.lesson.trim().length>=8 && c.lesson.length<=280 &&
    !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(c.lesson),'Use one short plain-text lesson')
  need(Array.isArray(c.tags) && c.tags.length>=2 && c.tags.length<=8 &&
    new Set(c.tags).size===c.tags.length && concepts(c.tags).length>=2 && c.tags.every(t=>typeof t==='string' && t.length<=40 &&
    tokens(t).length===1 && tokens(t)[0]===t),'Use 2–8 distinct lower-case keywords')
}
const verdicts = new Map([[-4,'invalid samples'],[-3,'unresolved error'],[-2,'regression'],[-1,'need three cases'],
  [0,'no proven gain'],[1,'accuracy improved'],[2,'speed improved']])
export function assess(trial) {
  validate(trial)
  const cases = trial.cases
  need(Array.isArray(cases) && cases.length>=1 && cases.length<=256,'Expected 1–256 cases')
  const repeats=cases[0]?.runs?.length
  need(Number.isInteger(repeats) && repeats>=1 && repeats<=32,'Expected 1–32 pairs per case')
  const seen=new Set(), names=new Set(), encode=numbers(), rows=[]
  const micros = v => {
    if (v==null) return 0
    need(Number.isFinite(v) && v>0,'Invalid time')
    return v>100000 ? 0 : Math.round(v*1000)
  }
  for (const c of cases) {
    need(slug(c.id) && !names.has(c.id),'Case IDs must be distinct')
    names.add(c.id)
    const input = key(c.input)
    need(!seen.has(input),'Repeated input cannot count as a new case')
    seen.add(input)
    need(Array.isArray(c.runs) && c.runs.length===repeats,'Unpaired runs')
    for (const r of c.runs) rows.push(encode(key(c.expected)),encode(key(r.before)),encode(key(r.after)),
      micros(r.beforeMs),micros(r.afterMs))
  }
  return block(rows,(p,n)=>block([0,0,0,0,0],(q,m)=>{
    const decision=core.verdict(p,n,cases.length,repeats,q,m)
    const [before,after,fixed,regressed,faster] = view(q,m)
    const evidence = {cases:cases.length,repeats,pairs:cases.length*repeats,before,after,fixed,regressed,faster}
    let accepted=decision>0, reason=verdicts.get(decision)
    // A reserved case can veto a promotion. It cannot improve the original grade.
    if ('fresh' in trial) {
      const c=trial.fresh
      need(slug(c.id) && !names.has(c.id) && !seen.has(key(c.input)),'The fresh case must be distinct')
      need(Array.isArray(c.runs) && c.runs.length===repeats,'Missing fresh pairs')
      const target=key(c.expected)
      const correct=c.runs.every(r=>{key(r.before);return key(r.after)===target})
      const times=c.runs.map(r=>[micros(r.beforeMs),micros(r.afterMs)])
      const fast=times.every(([b,a])=>b>0 && a>0 && a<=2*b) &&
        times.filter(([b,a])=>20*a<=17*b).length*5>=times.length*4
      evidence.freshPassed=correct && (decision!==2 || fast)
      if(accepted && !evidence.freshPassed){accepted=false;reason='fresh check failed'}
    }
    return {id:trial.id,profile:profile(trial.profile),tags:trial.tags,lesson:trial.lesson,
      decision:reason,eligible:accepted,evidence,approval:digest(key(trial)).slice(0,16)}
  }))
}
export function select(prompt,cards=[],model='default') {
  profile(model)
  const encode=numbers(), words=concepts(tokens(prompt.slice(0,32768))).map(encode)
  return block(words,(p,n)=>{
    let best=null, score=0
    for (const c of cards) {
      if (c.profile!==model || !c.eligible) continue
      validate(c)
      const weight=block(concepts(c.tags).map(encode),(q,m)=>core.rank(p,n,q,m,1))
      if (weight>score) { best=c;score=weight }
    }
    return best
  })
}
export function brief(card) {
  const first='FMP · First Motion Protocol. Identify the acceptance check before acting. Use the simplest reliable path. For revisions, recheck unchanged work before reuse and rebuild affected steps. For measured optimization, try another safe strategy below target. Pause above 10× and ask before further tuning.'
  const last='Verify the result, keep passing cases intact, and report a repeatable miss for review.'
  return card ? [first,'Relevant historical check, only if consistent with the current request:',
    JSON.stringify(card.lesson),last].join(' ') : first+' '+last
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
