// First Move Protocol · Frank Sharpe · MIT
// Compare full builds, FMP and explicit manual reuse with all the same checks.
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {createWorkflow,choosePath} from '../skills/fmp/scripts/workflow.mjs'
import {digest} from '../skills/fmp/scripts/engine.mjs'
import {draw} from './forge/scene/render.mjs'
const batches=[16,23,31,32]
const median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)]
const fixtures={
  'invoice totals':{
    prepare:revision=>Array.from({length:25000},(_,i)=>[i,100+(i+revision)%800,1+i%5].join(',')).join('\n'),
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
  for(const count of batches)for(const changed of (count===32?[false,true]:[count===23])){
    const row={name,count,changed,full:[],fmp:[],manual:[],baseBuilds:[]}
    let lastOutput
    for(let i=-1;i<5;i++){
      const results={}
      const order=['full','fmp','manual']
      for(const k of order.slice(i%3).concat(order.slice(0,i%3)))results[k]=await measure(name,f,changed,k,count)
      assert.deepStrictEqual(results.fmp.out,results.full.out)
      assert.deepStrictEqual(results.manual.out,results.full.out)
      lastOutput=results.full.out
      if(i>=0){
        for(const k of order)row[k].push(results[k].ms)
        row.baseBuilds.push(results.fmp.builds)
      }
    }
    row.vsFull=median(row.full)/median(row.fmp)
    row.vsManual=median(row.manual)/median(row.fmp)
    row.result=digest(JSON.stringify(lastOutput))
    report.comparisons.push(row)
  }
  for(const incumbent of ['full','manual']){
    const samples=report.comparisons.filter(r=>r.name===name&&(r.count!==32||r.changed))
    const cases=samples.map(r=>({
      id:'n'+r.count,input:[name,r.count,r.changed],expected:r.result,
      runs:r.fmp.map((ms,i)=>({before:r.result,after:r.result,beforeMs:r[incumbent][i],afterMs:ms}))
    }))
    const scope={project:name,version:'1-vs-'+incumbent,environment:process.version,profile:'cpu',id:'report-edits'}
    const record={project:name,version:scope.version,environment:scope.environment,
      trial:{id:scope.id,profile:scope.profile,tags:['batch','report'],lesson:'Reuse verified work on repeated edits.',cases:cases.slice(0,3),fresh:cases[3]}}
    const start=performance.now()
    const decision=choosePath(scope,record)
    const decisionMs=performance.now()-start
    const selected=decision.path==='candidate'?'fmp':incumbent
    // An extra 37-edit sequence, unseen by the selector. All comparisons retain losses.
    const live={incumbent:[],selected:[]}
    for(let i=0;i<5;i++){
      const result={}
      for(const k of i%2?['selected','incumbent']:['incumbent','selected']){
        const v=await measure(name,f,true,k==='selected'?selected:incumbent,37)
        live[k].push(v.ms)
        result[k]=v.out
      }
      assert.deepStrictEqual(result.selected,result.incumbent)
    }
    report.routes.push({name,incumbent,decision,decisionMs,selected,live,
      vsCurrent:median(live.incumbent)/(median(live.selected)+decisionMs)})
    if(process.argv[2]&&name==='invoice totals'&&incumbent==='full'){
      const {writeFileSync}=await import('node:fs')
      for(const [key,value] of Object.entries({scope,record}))writeFileSync(process.argv[2]+'/'+key+'.json',JSON.stringify(value,null,2)+'\n')
    }
  }
}
console.log(JSON.stringify(report,null,2))
