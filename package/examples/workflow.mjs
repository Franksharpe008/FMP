// First Move Protocol · Frank Sharpe · MIT
// Compare full builds, FMP and explicit manual reuse with all the same checks.
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {createWorkflow,choosePath} from '../skills/fmp/scripts/workflow.mjs'
import {digest} from '../skills/fmp/scripts/engine.mjs'
import {draw} from './forge/scene/render.mjs'
import {advise} from '../skills/fmp/scripts/advisor.mjs'
const schedule=advise(460,'null')
const {batches}=schedule
const fixtures={
  'invoice totals':{
    prepare:revision=>advise(630,String(revision),524288),
    build:csv=>{
      let cents=0,rows=0
      for(const line of csv.split('\n')){
        const [id,price,n]=line.split(',').map(Number)
        assert.equal(id,rows++)
        cents+=price*n
      }
      return {rows,cents}
    },
    verify:r=>r.rows===25000&&Number.isSafeInteger(r.cents),
    revise:(r,i)=>({balanceCents:r.cents-100*i,order:i})
  },
  'JavaScript syntax':{
    prepare:revision=>Array.from({length:1200},(_,i)=>'function f'+i+'(x){return x+'+(i+revision)+'}').join('\n'),
    build:source=>{
      const script=new Script(source)
      return {compiled:script instanceof Script,lines:source.split('\n').length}
    },
    verify:r=>r.compiled===true&&r.lines===1200,
    revise:(r,i)=>({status:r.compiled,report:i,lines:r.lines})
  },
  'Orbit frame manifest':{
    prepare:revision=>revision,
    build:frame=>({rgbaHash:digest(draw(240,144,frame)),frame}),
    verify:(r,i)=>r.frame===i.source&&/^[a-f0-9]{64}$/.test(r.rgbaHash),
    revise:(r,i)=>({image:r.rgbaHash,caption:'Shot '+i})
  },
  'tiny control':{
    prepare:r=>r,
    build:r=>r+1,
    verify:(r,i)=>r===i.source+1,
    revise:(r,i)=>r+i
  }
}
const measure=async(name,f,changed,mode,count)=>{
  const start=performance.now()
  const run=mode==='fmp'?createWorkflow({immutable:true}):null
  const out=[]
  let previous,prevKey,builds=0
  for(let i=0;i<count;i++){
    const source=changed&&i>=count/2?1:0
    const input={source,digest:f.ids[source]}
    const build=({source})=>f.build(f.data[source])
    const finish=(i,r)=>f.revise(r.base,i)
    const verify=(r,i,d)=>JSON.stringify(r)===JSON.stringify(f.revise(d.base,i))
    if(mode==='fmp'){
      const r=await run({project:name,environment:process.version,profile:'cpu',steps:[
        {id:'base',version:'1',input,build,verify:f.verify,pure:true},
        {id:'report',version:'1',input:i,depends:['base'],build:finish,verify,pure:true}
      ]})
      builds+=+(r.steps[0].action==='built')
      out.push(r.outputs)
    } else {
      if(mode==='full'||prevKey!==input.digest){previous=build(input);prevKey=input.digest;builds++}
      assert.equal(f.verify(previous,input),true)
      const d={base:previous}
      const report=finish(i,d)
      assert.equal(verify(report,i,d),true)
      out.push({base:previous,report})
    }
  }
  return {ms:performance.now()-start,builds,out}
}
const report={node:process.version,batches,comparisons:[],routes:[]}
for(const [name,f] of Object.entries(fixtures)){
  f.data=[f.prepare(0),f.prepare(1)]
  f.ids=f.data.map(v=>digest(JSON.stringify(v)))
  for(const {count,changed} of schedule.series){
    const rounds=[]
    let lastOutput
    for(const order of schedule.orders){
      const results={}
      for(const k of order)results[k]=await measure(name,f,changed,k,count)
      const {full,fmp,manual}=results
      assert.deepStrictEqual(fmp.out,full.out)
      assert.deepStrictEqual(manual.out,full.out)
      lastOutput=full.out
      rounds.push({full:full.ms,fmp:fmp.ms,manual:manual.ms,builds:fmp.builds})
    }
    const result=digest(JSON.stringify(lastOutput))
    report.comparisons.push(advise(531,JSON.stringify({name,count,changed,rounds,result})))
  }
  for(const incumbent of schedule.incumbents){
    const {scope,record}=advise(461,JSON.stringify({name,incumbent,environment:process.version,comparisons:report.comparisons}),32768)
    const start=performance.now()
    const decision=choosePath(scope,record)
    const decisionMs=performance.now()-start
    const selected=decision.path==='candidate'?'fmp':incumbent
    // An extra 37-edit sequence, unseen by the selector. All comparisons retain losses.
    const live={incumbent:[],selected:[]}
    for(const order of schedule.live){
      const result={}
      for(const k of order){
        const v=await measure(name,f,true,k==='selected'?selected:incumbent,schedule.extra)
        live[k].push(v.ms)
        result[k]=v.out
      }
      assert.deepStrictEqual(result.selected,result.incumbent)
    }
    report.routes.push({name,incumbent,decision,decisionMs,selected,live,
      vsCurrent:advise(532,JSON.stringify({live,decisionMs}))})
    if(process.argv[2]&&name==='invoice totals'&&incumbent==='full'){
      const {writeFileSync}=await import('node:fs')
      for(const [key,value] of Object.entries({scope,record}))writeFileSync(process.argv[2]+'/'+key+'.json',JSON.stringify(value,null,2)+'\n')
    }
  }
}
console.log(JSON.stringify(report,null,2))
