import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepare,check} from '../skills/fmp/scripts/dev-repair.mjs'
import {digest} from '../skills/fmp/scripts/engine.mjs'
const samples=['cost','duty','price','notes'].map(k=>({file:k+'.py',source:k+' = 4\n'}))
const small={task:'a',issue:'cost should round up',sources:samples.slice(0,3)}
const edit={file:'cost.py',before:'4',after:'5'}
const body={decision:'propose',expected:'round up',preserve:'currency',missing_context:'',edits:[edit]}
function packet(context=small,proposal=body){
 return structuredClone({context,prior:prepare(context),proposal})
}
test('complete scope at boundaries and explicit selection for larger jobs',()=>{
 assert.equal(prepare(small).mode,'complete')
 const larger={...small,sources:samples}
 assert.equal(prepare(larger).mode,'navigate')
 assert.throws(()=>check(packet(larger)),/Select/)
 assert.equal(check(packet({...larger,selected:['cost.py']})).action,'test')
 for(const selected of [['cost.py','cost.py'],['none.py'],[],samples.map(f=>f.file)])assert.throws(()=>prepare({...larger,selected}))
 for(const len of [16384,16385])assert.equal(prepare({...small,sources:[{file:'x.py',source:'π'.repeat(len)}]}).mode,len===16384?'complete':'navigate')
})
test('receipt matches the exact reconstructed bytes but never grants permission',()=>{
 const v=packet()
 v.context.sources.reverse()
 const result=check(v)
 assert.equal(result.permission,false);assert.equal(result.action,'test')
 assert.equal(result.updated[0].digest,digest(JSON.stringify('cost = 5\n')))
 assert.equal(v.context.sources[2].source,'cost = 4\n')
})
test('holds and incomplete responses',()=>{
 const hold=packet(small,{...body,decision:'hold',missing_context:'missing caller',edits:[]})
 assert.equal(check(hold).action,'hold')
 assert.equal(check(hold).permission,false)
 for(const change of [{decision:'hold'},{decision:'pass'},{missing_context:'something'}, {permission:true}])assert.throws(()=>check(packet(small,{...body,...change})))
 for(const change of [{edits:[]},{preserve:' '},{expected:' '},{edits:[{...edit,before:'unknown'}]},{edits:[{...edit,after:'4'}]},{edits:[edit,{...edit,before:'5',after:'4'}]}])assert.equal(check(packet(small,{...body,...change})).action,'revise')
})
for(const k of ['task','issue','outside','scope','permission','snapshot','file-list']){
 test('approval expires on '+k,()=>{
  const p=packet({...small,sources:samples,selected:['cost.py']})
  if(k==='task'||k==='issue')p.context[k]+='x'
  if(k==='outside')p.context.sources[3].source+=' '
  if(k==='scope')p.context.selected.push('duty.py')
  if(k==='permission')p.prior.permission=true
  if(k==='snapshot')p.prior.snapshot='other'
  if(k==='file-list')p.prior.files.push('duty.py')
  assert.throws(()=>check(p),/Stale/)
 })
}
test('avoid broad, ambiguous or unauthorized replacements',()=>{
 for(const change of [{file:'../x'},{file:'notes.py'},{after:'x'.repeat(14010)},{before:4},{after:'z\0'}])assert.throws(()=>check(packet(small,{...body,edits:[{...edit,...change}]})))
 const overlapping=packet({...small,sources:[{file:'cost.py',source:'xxx'}]},{...body,edits:[{...edit,before:'xx'}]})
 assert.equal(check(overlapping).action,'revise')
 const p=packet(small,{...body,edits:[{...edit,after:'$&'}]})
 assert.equal(check(p).updated[0].digest,digest(JSON.stringify('cost = $&\n')))
})
const trace={...small,sources:[...samples,{file:'lib/x.py',source:'class Rounder:\n    def scale(self):\n        return 4\n\nclass Other:\n    pass'}],issue:'Rounder fails\nFile ~/repo/lib/x.py:3, in Rounder.scale(self)'}
test('unique title, declaration and in-scope frame agree',()=>{
 assert.equal(prepare(trace).mode,'trace')
 assert.deepEqual(prepare(trace).files,['lib/x.py'])
 assert.equal(prepare(trace).permission,false)
})
test('unrelated or ambiguous frame falls back to navigation',()=>{
 for(const issue of [trace.issue.replace(':3',':6'),trace.issue.replace('lib/','else/'),trace.issue.replace('Rounder fails','Other fails'),trace.issue.split('\n')[0]]){
  assert.equal(prepare({...trace,issue}).mode,'navigate')
 }
 assert.equal(prepare({...trace,sources:[...trace.sources,{file:'y.py',source:'class Rounder: pass'}]}).mode,'navigate')
})
test('a redundant line beside an effective change keeps only the real change',()=>{
 const p=packet(small,{...body,edits:[{file:'duty.py',before:'4',after:'4'},edit]})
 const plan=check(p)
 assert.equal(plan.action,'test')
 assert.deepEqual(plan.updated.map(x=>x.file),['cost.py'])
})
