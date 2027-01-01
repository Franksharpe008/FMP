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

function measure(work,run) {
  const {visits,passes}=draw(7,work), samples=[[],[]]
  for(const {side,retain} of visits){
    const start=performance.now()
    run(side,passes)
    if(retain)samples[side].push(performance.now()-start)
  }
  return draw(8,{work,samples}).map((index,k)=>samples[k][index])
}

async function schedules() {
  const suite=dir=>api(dir,'shift')
  const ref=await suite(baseline), next=await suite(current)
  const samples=Object.values(JSON.parse(fs.readFileSync(baseline+'/package/examples/shift/cases.json')))
  const fixtures=[...samples,...draw(1)]
  const run=(impl,f,n)=>{try{return impl.schedule(f,n)}catch(e){return e.message}}
  for(const f of fixtures) for(const n of [1,32,5000])assert.deepEqual(run(next,f,n),run(ref,f,n),JSON.stringify(f))
  console.log({checks:fixtures.length*3})
  for(const [name,set] of [['six reference factories',samples],['random mix',fixtures.slice(6,406)]]){
   const [original,blood]=measure(name,(side,passes)=>{
    const impl=[ref,next][side]
    for(let j=0;j<passes;j++)for(const row of set)run(impl,row,200000)
   })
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
  const medians=measure('workshop',side=>{
    const impl=[original,candidate][side]
    for(const job of list)impl.shop(job)
  })
  console.log('medians in ms per 400 workshop jobs',medians)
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
  const medians=measure('creative',side=>{
    const impl=[prior,next][side]
    for(const set of sets)impl.originality(set)
  })
  console.log('medians in ms per 150 fresh comparisons',medians)
}

async function records() {
  const load=d=>api(d,'reconcile')
  const [prior,next]=await Promise.all([load(baseline),load(current)])
  const batches=draw(4),a=batches.at(-1)
  for(const x of batches)assert.deepEqual(next.reconcile(x),prior.reconcile(x))
  const checks=batches.length
  const mediansMs=measure('records',side=>[prior,next][side].reconcile(a))
  console.log({checks,mediansMs})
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
  const medianStartupAndCheckMs=measure('startup',side=>exec(side,JSON.stringify(base)))
  console.log({checks,medianStartupAndCheckMs})
}


await schedules()
await workshop()
await creative()
await records()
if(native){
  const temp=fs.mkdtempSync(join(tmpdir(),'fmp-native-'))
  try{await receipts(temp)}finally{fs.rmSync(temp,{recursive:true,force:true})}
}
