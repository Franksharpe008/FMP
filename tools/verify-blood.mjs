// Frank Sharpe · MIT. Replays the existing Node API against a trusted checkout.
// The two directories must contain independent builds. This process never installs
// a skill, modifies the baseline or calls a model.
import assert from 'node:assert/strict'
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
  let seed=86677
  function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed* n/4294967296)}
  const fixtures=[...samples, ...Array.from({length:3000},()=>{
   const jobs=Array.from({length:rand(8)+1},(_,i)=>{
   const lo=rand(9),end=lo+rand(13)+1
   return [['A','B','C','AB','AC','BC','ABC'][rand(7)],lo,end,1+rand(5),i&&rand(2)?[rand(i)]:[]]})
   const times=()=>Array.from({length:rand(5)},()=>rand(14))
   return {closed:{A:times(),B:times(),C:times()},jobs}
  })]
  for (const d of [1,2,31,32,33,63,64])for(const x of [[],[0],[32],[63],[63,63]])fixtures.push({closed:{A:x,B:[],C:[]},jobs:[['ABC',0,64,d,[]]]})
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
  let seed=199901
  function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
  const list=[]
  for(let i=0;i<400;i++){
   const n=[64,32,1][i]??rand(10)+1,m=[16,32,1][i]??rand(8)+1
   const jobs=Array.from({length:n},()=>{let a=Array.from({length:m},(_,j)=>[j,i<2?100000:rand(9)]);for(let j=m-1;j>0;j--){let k=rand(j+1);[a[k],a[j]]=[a[j],a[k]]}return a})
   const req={jobs,id:'x',protocol:'fmp/shop/1',proposal:null,revision:1}
   const result=original.shop(req)
   assert.deepEqual(candidate.shop(req),result)
   const withPlan={...req,proposal:result.plan}
   assert.deepEqual(candidate.shop(withPlan),original.shop(withPlan))
   const next={protocol:'fmp/shop-revision/1',id:'x',revision:2,started:false,baseline:{id:'x',revision:1,jobs,plan:result.plan},jobs:jobs.map(row=>row.map(([k])=>[k,rand(30)]))}
   assert.deepEqual(candidate.reviseShop(next),original.reviseShop(next))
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
  let seed=27,checks=0
  const rand=n=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n)
  const tokens=['café','cafe\u0301','2','β','夜','घ','straße','℉','½','red','green','purple','WHITE','yellow','ﬀ','four','1','𝔅','İ','０','😀🛝x','ﷺ','ماء','rhythm']
  const phrase=n=>Array.from({length:n},()=>tokens[rand(tokens.length)]).join(' ')
  const row=id=>({id,idea:phrase(1+rand(13)),structure:phrase(1+rand(12)),mechanism:phrase(1+rand(7)),excerpt:rand(4)?phrase(1+rand(30)):undefined,fitsBrief:[undefined,true,false][rand(3)]})
  const run=x=>{assert.deepEqual(b(x),a(x));assert.deepEqual(b.stats(),a.stats());checks++}
  const sets=[]
  for(let n=0;n<600;n++){
   const references=Array.from({length:rand(7)},(_,i)=>row('r'+i))
   const directions=Array.from({length:1+rand(5)},(_,i)=>row('d'+i))
   const locked=['idea','structure','mechanism'].filter(()=>rand(2))
   const required={...directions[0]}
   const x={brief:'Compare details',locked,required,references,directions}
   run(x);run(x)
   directions[0].excerpt='fire ice sea sun stars moon Mars'
   if(directions[1])directions[1].excerpt='cloud fire ice sea sun stars moon Mars light'
   x.locked=x.locked.reverse()
   run(x); x.directions.reverse();run(x)
   if(n<150)sets.push(x)
  }
  for(const n of [5,6,7,8,512,513,1024,1534,2040]){
   const phrase='a '.repeat(n-1)+'b'
   const x={brief:'Check me',directions:[{...row('a'),excerpt:phrase},{...row('b'),excerpt:'c '+phrase}]}
   run(x)
   x.directions[1].excerpt='a '.repeat(n-1)+'c';run(x)
  }
  const wide=Array.from({length:60},(_,i)=>({...row('z'+i),excerpt:'ﷺ'.repeat(4096)}))
  run({brief:'Normalization',references:wide.slice(12),directions:wide.slice(0,12)})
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
  let seed=27,checks=0
  const rand=n=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n)
  const tokens=['café','cafe\u0301','2','β','夜','घ','__proto__','toString','½','red','green','purple','WHITE','yellow','ﬀ','four','1','𝔅','İ','０','😀🛝x','ﷺ','ماء','rhythm']
  const any=()=>tokens[rand(tokens.length)]
  const batch=n=>{
   const expected=Array.from({length:n},(_,i)=>({id:any()+'#'+i,run:any(),value:any(),keep:!!rand(2)}))
   const returned=[]
   for(let i=0;i<n;i++){
    const {id,run,value}=expected[rand(n)]
    returned.push({id:rand(10)?id:'unknown'+rand(5),run:rand(3)?run:any(),value:rand(2)?value:any()})
   }
   return {expected,returned}
  }
  for(let i=0;i<1000;i++){
   const x=batch(i===0?10000:1+rand(49))
   assert.deepEqual(next.reconcile(x),prior.reconcile(x)); checks++
  }
  const a=batch(10000);a.returned=a.returned.map((v,i)=>({...v,id:'z'+i}))
  assert.deepEqual(next.reconcile(a),prior.reconcile(a));checks++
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
  const verify=(value,file=false)=>{
   const input=typeof value==='string'?value:JSON.stringify(value)
   if(file)fs.writeFileSync(join(temp,'runs.json'),input)
   assert.deepEqual(exec(true,input,file),exec(false,input,file))
   checks++
  }
  const base=[['name','02','name','02'],['name','02','name','2'],[' a','x','a','x'],['é','a','é','a']]
  for(const value of [base,[],[['a','b','c']],[[null,null,null,null]], '3','{}','[[','{}{}',
   ...[' ','\ufeff','\u0085','\u2028','\u200b','\u3000','é','０','🦉'.repeat(256),'🦉'.repeat(257),'x'.repeat(512),'x'.repeat(513)].map(v=>[[v,'a',v,'b']]),
   Array.from({length:50000},(_,i)=>base[i%4]),Array(50001).fill(base[0]),' '.repeat(2097153)+JSON.stringify(base)]){
   verify(value);verify(value,true)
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
