import test from 'node:test'
import assert from 'node:assert/strict'
import {createRates} from '../skills/fmp/scripts/rates.mjs'
import {resolveWork} from '../skills/fmp/scripts/resolve.mjs'
const data=()=>({id:'unit',terms:{rows:[['001','x',8],['1','x',8],['z','X',8],['k','x',6]],region:'x',old:8,new:9,protected:['1']},proposal:[9,9,9,9]})
test('caller changes cannot mutate an open book or its answers',()=>{
 const f=createRates(),d=data()
 const a=f({revision:null,open:[d],final:false})
 d.terms.rows[0][2]=12;a.results[0].prices[0]=12
 const last=f({revision:a.revision,patch:[],final:true})
 assert.deepEqual(last.results[0].prices,[9,8,8,6])
 assert.equal(last.results[0].repaired,true)
 assert.throws(()=>f({revision:last.revision,patch:[],final:true}))
})
test('review errors do not consume a revision or permit accidental term changes',()=>{
 const f=createRates(),d=data(),a=f({revision:null,open:[d],final:false})
 const patch={id:'unit',protected:['001'],proposal:[8,9,8,6]}
 for(const bad of [{protected:['bad']},{terms:d.terms},{id:'other'},{protected:['1','1']}]){
  assert.throws(()=>f({revision:a.revision,patch:[{...patch,...bad}],final:false}))
 }
 assert.throws(()=>f({revision:null,patch:[patch],final:false}))
 const result=f({revision:a.revision,patch:[patch],final:true})
 assert.deepEqual(result.results[0].prices,patch.proposal)
 assert.equal(result.results[0].repaired,false)
})
test('public in-process price API matches the older independent checker on unseen edits',()=>{
 for(let k=1;k<=25;k++){
  const d=data(),apply=createRates()
  d.terms.rows=Array.from({length:k*7},(_,i)=>['L'+i,i%4?'x':'y',i%5?8:3])
  d.terms.protected=[]
  let revision=null
  for(let i=0;i<19;i++){
   const frozen=d.terms.rows.filter((_,j)=>(j+i)%7===0).map(r=>r[0])
   const proposal=d.terms.rows.map(r=>r[2])
   d.proposal=proposal;d.terms.protected=frozen
   const original=resolveWork({input:{prices:d.terms},candidate:{prices:proposal}})
   const result=apply({revision,final:i===18,...(i?{patch:[{id:d.id,protected:frozen,proposal}]}:{open:[d]})})
   assert.deepEqual(result.results[0].prices,original.answer.prices)
   assert.equal(result.results[0].repaired,original.repaired.length===1)
   if(i===16)assert.equal(result.full,true)
   revision=result.revision
  }
 }
})
test('bad IDs, input schema, amounts and duplicate prices are rejected',()=>{
 for(const edit of [x=>x.rows.push(x.rows[0]),x=>x.old=0.5,x=>x.new=-1,x=>x.region='',x=>x.extra=true,x=>x.rows[0][0]='']){
  const d=data()
  edit(d.terms)
  assert.throws(()=>createRates()({revision:null,open:[d],final:true}))
 }
})
