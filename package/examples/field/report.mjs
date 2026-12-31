// Recompute the release evidence with Node, offline. The caller supplies the records.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {reconcile} from '../../skills/fmp/scripts/reconcile.mjs'
import {casesFor,plan} from './cases.mjs'
const root=process.argv[2]
if(!root)throw Error('Supply the directory containing the five recorded JSONL files')
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const digestPattern=/^[0-9a-f]{64}$/
const seenModels=new Map()
function read(name,expected){
 const rows=readFileSync(join(root,name+'.jsonl'),'utf8').trim().split('\n').map(l=>JSON.parse(l))
 assert.equal(rows.length,expected,name+' is incomplete')
 const keys=new Set()
 for(const row of rows){
  const model=row.profile??row.model
  assert.ok(plan.models.includes(model))
  assert.match(row.modelDigest,digestPattern)
  if(!seenModels.has(model))seenModels.set(model,row.modelDigest)
  assert.equal(row.modelDigest,seenModels.get(model),'profile changed')
  const key=JSON.stringify([model,row.kind,row.n,row.rep])
  assert.ok(!keys.has(key),'duplicate comparison')
  keys.add(key)
 }
 return rows
}
function checkBatch(row,seed){
 const sample=casesFor(row.kind,row.n,seed)
 if(seed!==730191&&seed!==731126)assert.equal(row.inputDigest,hash(sample.batch))
 assert.deepEqual(reconcile(sample.batch).findings,sample.issues)
 return sample.issues
}
function duration(value){
 assert.ok(typeof value==='number' && Number.isFinite(value) && value>0)
}
function summary(rows,modes){
 return Object.fromEntries(plan.models.map(name=>{
  const part=rows.filter(r=>(r.profile??r.model)===name)
  assert.equal(part.length,rows.length/2)
  return [name,Object.fromEntries(modes.map(mode=>{
   const all=part.map(r=>r[mode])
   const times=all.map(r=>r.totalMs??r.ms).sort((a,b)=>a-b)
   const n=times.length
   return [mode,{exact:all.filter(r=>r.correct).length,total:n,unscorable:all.filter(r=>r.error||r.malformed||['truncated','shape'].includes(r.status)).length,
    calls:all.reduce((s,r)=>s+(r.calls??1),0),totalMs:+times.reduce((a,b)=>a+b,0).toFixed(3),
    medianMs:+((times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2).toFixed(3)}]
  }))]
 }))
}
const report={},phases={}
for(const [stage,ids] of Object.entries(plan.stages)){
 const rows=phases[stage]=read(stage,ids.length*plan.models.length*plan.presets.length)
 for(const r of rows){
  assert.equal(r.stage,stage)
  assert.equal(r.repeat,0)
  assert.ok(ids.includes(r.n))
  const target=checkBatch(r).map(x=>x.join('|')).sort()
  const first=(plan.presets.indexOf(r.kind)+r.n+plan.models.indexOf(r.model))%2
  assert.deepEqual(r.order,first?['guided','plain']:['plain','guided'])
  for(const mode of r.order){
   const x=r[mode]
   duration(x.ms)
   if(x.error){assert.equal(x.correct,false);continue}
   assert.match(x.answerDigest,digestPattern)
   assert.equal(x.correct,x.answerDigest===hash(target))
   assert.equal(x.count,target.length)
   assert.equal(x.empty,x.received===0)
   if(x.correct){assert.equal(x.missing,0);assert.equal(x.extra,0);assert.equal(x.received,x.count)}
  }
 }
 report[stage]=summary(rows,['plain','guided'])
}
report.instructionEligible=[]
for(const model of plan.models)for(const kind of plan.presets){
 const eligible=['calibration','validation'].every(stage=>{
  const rows=phases[stage].filter(r=>r.model===model&&r.kind===kind)
  const n=m=>rows.filter(r=>r[m].correct).length
  const cost=m=>rows.reduce((s,r)=>s+r[m].ms,0)
  return n('guided')>n('plain')&&!rows.some(r=>r.plain.correct&&!r.guided.correct)&&cost('guided')<=cost('plain')*1.15
 })
 if(eligible)report.instructionEligible.push({model,kind})
}
const formats=read('format',32)
for(const r of formats){
 assert.ok(r.n>=48&&r.n<64&&r.kind===plan.presets[r.n%3])
 const ids=checkBatch(r,1417293).map(x=>x.join('|')).sort()
 assert.deepEqual(r.order,(r.n+plan.models.indexOf(r.model))%2?['object','string']:['string','object'])
 for(const m of r.order){
  const x=r[m]
  duration(x.ms)
  assert.ok(['correct','incorrect','shape','truncated'].includes(x.status))
  if(['correct','incorrect'].includes(x.status))assert.equal(x.correct,hash(ids)===hash(x.answer))
  assert.equal(x.correct,x.status==='correct')
 }
}
report.format=summary(formats,['string','object'])
const transfer=read('transfer',32)
const sequence=[['shipping',25],['sound',26],['publishing',28],['sound',31],['shipping',34],['publishing',37],['shipping',39],['sound',43]]
let firstRecovered=0,followUpNoCall=0
for(const r of transfer){
 assert.ok([0,1].includes(r.rep))
 assert.deepEqual(sequence[r.idx],[r.kind,r.n])
 assert.deepEqual(r.order,(r.idx+r.rep+plan.models.indexOf(r.profile))%2?['model','local','adaptive']:['adaptive','local','model'])
 const target=hash(checkBatch(r,730191+r.rep*935).slice().sort())
 for(const m of r.order){
  const x=r[m]
  duration(x.totalMs);duration(x.internalMs)
  assert.ok(x.totalMs>=x.internalMs)
  assert.match(x.answer,digestPattern)
  assert.equal(x.correct,x.answer===target)
  if(x.malformed)assert.equal(x.rawCorrect,false)
  if(m==='model'){assert.equal(x.calls,1);assert.equal(x.rawCorrect,x.correct)}
  if(m==='local'){assert.equal(x.calls,0);assert.equal(x.first,'index')}
 }
 const a=r.adaptive
 assert.equal(a.first,a.attempts[0].name)
 assert.equal(a.calls,a.attempts.filter(x=>x.name==='agent').length)
 assert.equal(a.attempts.at(-1).reason,'verified')
 if(r.idx===0&&a.calls===1&&a.rawCorrect===false&&a.correct&&a.attempts.at(-1).name==='index')firstRecovered++
 if(r.idx>0&&a.calls===0&&a.first==='index'&&a.correct)followUpNoCall++
}
report.transfer=summary(transfer,['model','adaptive','local'])
report.firstRecovered=firstRecovered
report.followUpNoCall=followUpNoCall
console.log(JSON.stringify(report,null,2))
