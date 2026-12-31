import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,readdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {makeIndex,catalog} from '../skills/fmp/scripts/retrieval.mjs'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const lesson={goal:'Do not keep this text',work:{input:{
 files:{names:['PrivateName.CSV','two.csv.bak'],extension:'csv'},
 stale:{rows:[['02','old','v3']],run:'new',version:'v3'},
 prices:{rows:[['01','East',40]],protected:['01'],region:'East',old:40,new:52},
 frames:{first:12,last:36,step:4}},candidate:{files:[],stale:[],prices:[52],frames:6}}}
const next={goal:'Resume work',input:{
 files:{names:['right.Js','bad.js.csv'],extension:'js'},
 stale:{rows:[['002','old','r'],['003','new','r']],run:'new',version:'r'},
 prices:{rows:[['04','South',73],['06','South',73]],protected:['04'],region:'South',old:73,new:84},
 frames:{first:17,last:41,step:3}}}
function harness(t){
 const home=mkdtempSync(join(tmpdir(),'fmp-retrieval-'))
 t.after(()=>rmSync(home,{recursive:true,force:true}))
 const call=(args,body,expected=0,changes={})=>{
  const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',input:JSON.stringify(body)+'\n',timeout:10000,
   env:{...process.env,FMP_HOME:home,FMP_PERSON:'one',FMP_PROJECT:'p',FMP_PROFILE:'x',FMP_ENVIRONMENT:'one',...changes}})
  assert.equal(r.status,expected,r.stderr)
  return expected===1?null:JSON.parse(r.stdout)
 }
 const find=()=>readdirSync(home,{recursive:true}).filter(x=>x.endsWith('.json')).map(x=>join(home,x))
 return {call,find}
}
test('fresh process recovers four distinct rules from checked misses and recomputes new values',t=>{
 const {call,find}=harness(t)
 assert.deepEqual(call(['first'],next,2).local,{})
 const learned=call(['cycle','--learn'],lesson)
 assert.equal(learned.learning.learned.length,4)
 assert.equal(learned.learning.probed.length,4)
 assert.equal(learned.learning.retrieved.length,0)
 const r=call(['first'],next)
 assert.equal(r.retrieved.length,4)
 assert.deepEqual(r.local,{files:['right.Js'],stale:['002'],prices:[73,84],frames:9})
 const repeat=call(['cycle','--learn'],lesson)
 assert.equal(repeat.learning.learned.length,0)
 assert.equal(repeat.learning.retrieved.length,4)
 assert.equal(find().length,1)
 assert.doesNotMatch(readFileSync(find()[0],'utf8'),/PrivateName|East|Do not keep|old|v3/)
})
test('profiles, models, project, environment and withdrawn shortcuts stay separate',t=>{
 const {call}=harness(t)
 call(['cycle','--learn'],lesson)
 for(const key of ['FMP_PERSON','FMP_PROJECT','FMP_PROFILE','FMP_ENVIRONMENT'])
  assert.equal(call(['first'],next,2,{[key]:'other'}).retrieved.length,0)
 call(['unlearn','prices'],null)
 call(['cycle','--learn'],lesson)
 const r=call(['first'],next,2)
 assert.deepEqual(r.remaining,['prices'])
 assert.equal(Object.hasOwn(r.local,'prices'),false)
 assert.equal(call(['first'],{goal:'Explain exceptions to a new customer'},2).retrieved.length,0)
})
test('success also probes without inventing a missing correction, corrupt evidence blocks reuse',t=>{
 const {call,find}=harness(t)
 const v=call(['live','--learn'],{revision:null,jobs:[{id:'a',request:{goal:'test',work:{input:next.input}}}]})
 assert.equal(v.learning.probed.length,4);assert.equal(v.learning.learned.length,0)
 assert.equal(find().length,0)
 call(['cycle','--learn'],lesson)
 const f=find()[0]
 writeFileSync(f,readFileSync(f,'utf8').replace('"blocked":false','"blocked":true'))
 call(['first'],next,1)
})
test('low-precision shortlisting followed by exact rescoring preserves the chosen checks',()=>{
 const items=catalog(),db=makeIndex(items)
 assert.equal(db.stats.bytes*4,db.stats.floatBytes)
 for(const item of items)for(const other of items){
  const q=item.check+' '+other.text
  assert.deepEqual(db.query(q,3,'compact'),db.query(q,3,'exact'))
 }
})
