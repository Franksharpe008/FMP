// Frank Sharpe · MIT. Replays the existing Node API against a trusted checkout.
// The two directories must contain independent builds. This process never installs
// a skill, modifies the baseline or calls a model.
import assert from 'node:assert/strict'
import {draw,implementations,measure} from './verification.mjs'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

const current=fileURLToPath(new URL('../',import.meta.url))
if(!process.argv[2])throw Error('Supply a trusted FMP baseline checkout and optionally the native binary')
const baseline=fs.realpathSync(process.argv[2])
assert.notEqual(baseline,fs.realpathSync(current),'Baseline and candidate are the same checkout')
const pair=implementations(baseline,current)
const native=process.argv[3]&&resolve(process.argv[3])

async function schedules() {
  const [ref,next]=await pair('shift')
  const samples=Object.values(JSON.parse(fs.readFileSync(baseline+'/package/examples/shift/cases.json')))
  const {limits,runs,fixtures:extra}=draw(9,samples.length)
  const fixtures=[...samples,...extra]
  const run=(impl,f,n)=>{try{return impl.schedule(f,n)}catch(e){return e.message}}
  for(const f of fixtures) for(const n of limits)assert.deepEqual(run(next,f,n),run(ref,f,n),JSON.stringify(f))
  console.log({checks:fixtures.length*limits.length})
  for(const {name,first,end,limit} of runs){
   const set=fixtures.slice(first,end)
   const [original,blood]=measure(name,(side,passes)=>{
    const impl=[ref,next][side]
    for(let j=0;j<passes;j++)for(const row of set)run(impl,row,limit)
   })
   console.log(name,{original,blood,ratio:original/blood})
  }
}

async function workshop() {
  const [original,candidate]=await pair('shop')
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
  measure('workshop',[original,candidate],list)
}

async function creative() {
  const [prior,next]=await pair('creative')
  const [a,b]=[prior.comparator(),next.comparator()]
  let checks=0
  const sets=[]
  for(const {request,steps} of draw(14)){
   for(const {edits,reverse,retain} of steps){
    for(const {target,index,key,value} of edits){
     const row=index===null?request[target]:request[target][index]
     row[key]=value
    }
    if(reverse)request[reverse].reverse()
    assert.deepEqual(b(request),a(request))
    assert.deepEqual(b.stats(),a.stats())
    checks++
    if(retain)sets.push(request)
   }
  }
  console.log({checks})
  measure('creative',[prior,next],sets)
}

async function records() {
  const [prior,next]=await pair('reconcile')
  const batches=draw(4),a=batches.at(-1)
  for(const x of batches)assert.deepEqual(next.reconcile(x),prior.reconcile(x))
  const checks=batches.length
  const mediansMs=measure('records',side=>[prior,next][side].reconcile(a))
  console.log({checks,mediansMs})
}

async function receipts(temp) {
  const cli=baseline+'/package/skills/fmp/scripts/fmp.mjs',path=join(temp,'runs.json')
  const exec=(side,input,file=false)=>{
   const args=side?['check-runs']:[cli,'check-runs']
   if(file)args.push(path)
   const r=spawnSync(side?native:process.execPath,args,{input:file?'':input,encoding:'utf8',maxBuffer:5000000})
   assert.ok([0,1].includes(r.status),r.signal||r.stderr)
   if(r.status)assert.equal(r.stdout,'')
   return r.status?'invalid':JSON.parse(r.stdout)
  }
  const {inputs,visits,startup}=draw(10),base=JSON.parse(startup)
  for(const {index,file} of visits){
   const input=inputs[index]
   if(file)fs.writeFileSync(path,input)
   assert.deepEqual(exec(true,input,file),exec(false,input,file))
  }
  const checks=visits.length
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
