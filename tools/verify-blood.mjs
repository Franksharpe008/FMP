// Frank Sharpe · MIT. Replays the existing Node API against a trusted checkout.
// The two directories must contain independent builds. This process never installs
// a skill, modifies the baseline or calls a model.
import assert from 'node:assert/strict'
import {draw} from './verification.mjs'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'

const current=fileURLToPath(new URL('../',import.meta.url))
if(!process.argv[2])throw Error('Supply a trusted FMP baseline checkout and optionally the native binary')
const baseline=fs.realpathSync(process.argv[2])
assert.notEqual(baseline,fs.realpathSync(current),'Baseline and candidate are the same checkout')
const api=(dir,name)=>import(pathToFileURL(join(dir,'package/skills/fmp/scripts',name+'.mjs')))
const native=process.argv[3]&&resolve(process.argv[3])

async function schedules() {
  const suite=dir=>api(dir,'shift')
  const ref=await suite(baseline), next=await suite(current)
  const samples=Object.values(JSON.parse(fs.readFileSync(baseline+'/package/examples/shift/cases.json')))
  const fixtures=[...samples,...draw(1)]
  const run=(impl,f,n)=>{try{return impl.schedule(f,n)}catch(e){return e.message}}
  for(const f of fixtures) for(const n of [1,32,5000])assert.deepEqual(run(next,f,n),run(ref,f,n),JSON.stringify(f))
  console.log({checks:fixtures.length*3})
  for(const [name,set] of [['six reference factories',samples],['random mix',fixtures.slice(6,406)]]){
   const durations=[[],[]],median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]
   for (let i=0;i<13;i++)for (const k of [i%2,1-i%2]){
   const impl=[ref,next][k],start=performance.now()
   for(let j=0;j<(set.length===6?20:1);j++) for (const row of set)run(impl,row,200000)
   if(i>1)durations[k].push(performance.now()-start)
   }
   const [original,blood]=durations.map(median)
   console.log(name,{original,blood,ratio:original/blood})
  }
}

async function workshop() {
  const loadShop=d=>api(d,'shop')
  const original=await loadShop(baseline),candidate=await loadShop(current)
  const list=[]
  for(const {request:req,revision} of draw(2)){
   const result=original.shop(req)
   assert.deepEqual(candidate.shop(req),result)
   const withPlan={...req,proposal:result.plan}
   assert.deepEqual(candidate.shop(withPlan),original.shop(withPlan))
   revision.baseline={id:req.id,revision:req.revision,jobs:req.jobs,plan:result.plan}
   assert.deepEqual(candidate.reviseShop(revision),original.reviseShop(revision))
   list.push(req)
  }
  console.log('1200 dispatch, reuse, and revision comparisons')
  const samples=[[],[]]
  for(let i=0;i<11;i++)for(let k of [i%2,1-i%2]){
   const impl=[original,candidate][k],start=performance.now()
   for(const job of list)impl.shop(job)
   if(i>1)samples[k].push(performance.now()-start)
  }
  console.log('medians in ms per 400 workshop jobs',samples.map(a=>a.sort((a,b)=>a-b)[4]))
}

async function creative() {
  const load=d=>api(d,'creative')
  const [prior,next]=await Promise.all([load(baseline),load(current)])
  const [a,b]=[prior.comparator(),next.comparator()]
  let checks=0
  const run=x=>{assert.deepEqual(b(x),a(x));assert.deepEqual(b.stats(),a.stats());checks++}
  const sets=[]
  for(const {request,changes} of draw(3)){
   // JSON carries undefined properties as null. Restore them in place so
   // both comparators see the same identities across repeated calls.
   const {required,references=[],directions}=request
   for(const row of [required,...references,...directions])if(row){
    row.excerpt??=undefined
    row.fitsBrief??=undefined
   }
   for(const {first,excerpts,reverse,retain} of changes){
    for(const [i,text] of excerpts.entries())directions[first+i].excerpt=text
    if(reverse)request[reverse].reverse()
    run(request)
    if(retain)sets.push(request)
   }
  }
  console.log({checks})
  let times=[[],[]]
  for(let i=0;i<18;i++)for(let j of [i%2,1-i%2]){
   const impl=[prior,next][j], start=performance.now()
   for(let set of sets)impl.originality(set)
   if(i>=3)times[j].push(performance.now()-start)
  }
  console.log('medians in ms per 150 fresh comparisons',times.map(t=>t.sort((x,y)=>x-y)[7]))
}

async function records() {
  const load=d=>api(d,'reconcile')
  const [prior,next]=await Promise.all([load(baseline),load(current)])
  const batches=draw(4),a=batches.at(-1)
  for(const x of batches)assert.deepEqual(next.reconcile(x),prior.reconcile(x))
  const checks=batches.length
  const t=[[],[]]
  for(let i=0;i<19;i++)for(const k of [i%2,1-i%2]){
   const start=performance.now()
   ;[prior,next][k].reconcile(a)
   if(i>3)t[k].push(performance.now()-start)
  }
  console.log({checks,mediansMs:t.map(t=>t.sort((a,b)=>a-b)[7])})
}

async function receipts(temp) {
  const bin=native, cli=baseline+'/package/skills/fmp/scripts/fmp.mjs'
  const exec=(native,input,path=false)=>{
   const args=native?['check-runs']:[cli,'check-runs']
   if(path)args.push(join(temp,'runs.json'))
   const r=spawnSync(native?bin:process.execPath,args,{input:path?'':input,encoding:'utf8',maxBuffer:5000000})
   assert.ok([0,1].includes(r.status),r.signal||r.stderr)
   if(r.status)assert.equal(r.stdout,'')
   return r.status?'invalid':JSON.parse(r.stdout)
  }
  let checks=0
  const cases=draw(5),base=JSON.parse(cases[0])
  for(const input of cases)for(const file of [false,true]){
   if(file)fs.writeFileSync(join(temp,'runs.json'),input)
   assert.deepEqual(exec(true,input,file),exec(false,input,file))
   checks++
  }
  const measurements=[[],[]]
  for(let i=0;i<20;i++)for(let j of [i%2,1-i%2]){
   const start=performance.now()
   exec(j,JSON.stringify(base))
   if(i>=3)measurements[j].push(performance.now()-start)
  }
  console.log({checks,medianStartupAndCheckMs:measurements.map(t=>t.sort((a,b)=>a-b)[8])})
}


await schedules()
await workshop()
await creative()
await records()
if(native){
  const temp=fs.mkdtempSync(join(tmpdir(),'fmp-native-'))
  try{await receipts(temp)}finally{fs.rmSync(temp,{recursive:true,force:true})}
}
