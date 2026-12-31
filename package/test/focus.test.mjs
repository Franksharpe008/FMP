import test from 'node:test'
import assert from 'node:assert/strict'
import {focus} from '../skills/fmp/scripts/dev-focus.mjs'
const data={task:'review',issue:'order_total ignores protected lines',sources:[{file:'src/other.py',source:'pass'},{file:'src/orders.py',source:'def order_total(items):\n    raise Exception("never run")'}]}
const prior=focus(data)
test('find definitions and return no authority',()=>{
 assert.equal(prior.candidates[0].file,'src/orders.py')
 assert.equal(prior.candidates[0].hits[0].line,1)
 assert.equal(prior.permission,false)
 assert.deepEqual(focus({...data,prior,sources:[...data.sources].reverse()},true),{task:'review',matched:true,permission:false})
 assert.deepEqual(focus({...data,issue:'Unrelated word'}).candidates,[])
})
for(const change of ['task','issue','unrelated','candidate','authority']){
 test('hold changed '+change,()=>{
  const x=structuredClone({...data,prior})
  if(change==='task'||change==='issue')x[change]+='-new'
  if(change==='unrelated')x.sources[0].source+=' '
  if(change==='candidate')x.prior.candidates=[]
  if(change==='authority')x.prior.permission=true
  assert.throws(()=>focus(x,true),/Changed/)
 })
}
test('deny duplicates, absolute names, test directories and extra fields',()=>{
 for(const file of ['src/orders.py','/tmp/a.py','../a.py','tests/f.py','p/test_a.py','p/a_test.py']){
  assert.throws(()=>focus({...data,sources:[...data.sources,{file,source:''}]}))
 }
 assert.throws(()=>focus({...data,solution:'x'}))
})
