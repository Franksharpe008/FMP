import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseCSV,reconcile,reconcileWithAgent} from '../skills/fmp/scripts/reconcile.mjs'
import browser from '../skills/fmp/scripts/batch.cjs'
import {plan,casesFor} from '../examples/field/cases.mjs'
const sample=casesFor('sound',2)
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const fixture=file=>fileURLToPath(new URL('../examples/field/'+file+'.csv',import.meta.url))
const run=(args,input='')=>spawnSync(process.execPath,[cli,'reconcile',...args],{input,encoding:'utf8'})
function privateHome(t){
  const home=mkdtempSync(join(tmpdir(),'fmp test '))
  const last=process.env.FMP_HOME,person=process.env.FMP_PERSON
  process.env.FMP_HOME=home
  process.env.FMP_PERSON='batch'
  t.after(()=>{
    if(last===undefined)delete process.env.FMP_HOME
    else process.env.FMP_HOME=last
    if(person===undefined)delete process.env.FMP_PERSON
    else process.env.FMP_PERSON=person
    rmSync(home,{recursive:true,force:true})
  })
  return home
}
test('CLI keeps count ties and exceptions visible and accepts corrected, reordered data',()=>{
  const expected=fixture('expected')
  const fail=run([expected,fixture('returned')])
  assert.equal(fail.status,2)
  assert.deepEqual(JSON.parse(fail.stdout).findings,[['duplicate','003'],['missing','004'],['protected','002'],['stale','001']])
  const pass=run([expected,fixture('corrected')])
  assert.equal(pass.status,0)
  assert.equal(JSON.parse(pass.stdout).state,'clean')
  assert.equal(run([expected,fixture('returned'),expected]).status,1)
})
test('declared cases agree with two implementations and the labels',()=>{
  for(const kind of plan.presets)for(const n of Object.values(plan.stages).flat()){
    const {batch,issues}=casesFor(kind,n)
    assert.deepEqual(reconcile(batch).findings,issues)
    assert.deepEqual(browser.reconcile(batch).findings,issues)
  }
})
test('IDs are case sensitive, preserve zeroes and can be object keys',()=>{
  const ids=['007','7','__proto__','ABC','abc','constructor','Å','A\u030a','𝌆']
  const returned=ids.map(id=>({id,run:'R2',value:'go'}))
  const expected=returned.map(row=>({...row,keep:false}))
  assert.equal(reconcile({expected,returned}).state,'clean')
  returned[0].id='ABC'
  returned.push({id:'x',run:'R2',value:'go'},{id:'x',run:'R2',value:'go'})
  assert.deepEqual(reconcile({expected,returned}).findings,[['duplicate','ABC'],['duplicate','x'],['missing','007'],['unexpected','x']])
})
test('stale beats a wrong value, and ambiguous duplicates are never auto-selected',()=>{
  const a={id:'A',run:'2',value:'red'},b={...a,run:'1',value:'blue'}
  const expected=[{...a,keep:true}]
  assert.deepEqual(reconcile({expected,returned:[b]}).findings,[['stale','A']])
  assert.deepEqual(reconcile({expected,returned:[b,a]}).findings,[['duplicate','A']])
  assert.deepEqual(reconcile({expected,returned:[]}).findings,[['missing','A']])
  assert.throws(()=>browser.reconcile({expected,returned:[b]},()=>[false]),/disagree/)
})
test('quoted CSV preserves escapes, literal spaces, commas and embedded line endings',()=>{
  const a=parseCSV('\ufeffid,run,value,keep\r\n"03", r,"a, ""b""\r\nc",true\r\n','expected')
  assert.deepEqual(a,[{id:'03',run:' r',value:'a, "b"\r\nc',keep:true}])
  assert.deepEqual(parseCSV('id,run,value\n','returned'),[])
  assert.equal(parseCSV('id,run,value\na,r,=1+1','returned')[0].value,'=1+1')
})
test('ambiguous and malformed records fail closed',()=>{
  const head='id,run,value,keep\n'
  for(const suffix of ['','a,1,,true','x,1,1,True','x,1,1','a,2,a",true','a,2,"x"z,true','a,1,"x,true',
    'a,1,1,true,','a,1,1,true\na,2,1,true','a,1,x,false\n\n','a,1,\u202ex,false','a,1,'+'a'.repeat(513)+',true']){
    assert.throws(()=>parseCSV(head+suffix,'expected'))
  }
  assert.throws(()=>parseCSV('id,run,value\na,r,v','expected'))
  assert.throws(()=>parseCSV('a'.repeat(1048577),'returned'))
  assert.throws(()=>reconcile({expected:[],returned:[]}))
  assert.throws(()=>reconcile({...sample.batch,unexpected:true}))
  for(const extra of [{id:3},{value:null},{run:4},{value:'\ud800'},{uncertain:true},{keep:1}]){
    assert.throws(()=>reconcile({...sample.batch,expected:[{...sample.batch.expected[0],...extra}]}))
  }
})
test('CLI rejects malformed UTF-8 and extra arguments without emitting a clean report',t=>{
  const dir=privateHome(t)
  const file=join(dir,'bad.csv')
  writeFileSync(file,Buffer.concat([Buffer.from('id,run,value\n001,R2,'),Buffer.from([255])]))
  for(const out of [run([fixture('expected'),file]),run([],Buffer.from([255])),run([],'{}')]){
    assert.equal(out.status,1)
    assert.equal(out.stdout,'')
  }
  assert.equal(run([],JSON.stringify(sample.batch)).status,2)
})
test('failed agent check changes the first method for matching work only',async t=>{
  const home=privateHome(t)
  const opts={project:'plan',profile:'small',environment:'test',ask:async()=>[]}
  const r=await reconcileWithAgent(sample.batch,opts)
  assert.deepEqual(r.findings,sample.issues)
  assert.deepEqual(r.attempts.map(a=>a.name),['agent','index'])
  const next=casesFor('publishing',7,177)
  const follow=await reconcileWithAgent(next.batch,opts)
  assert.deepEqual(follow.findings,next.issues)
  assert.equal(follow.first,'index')
  for(const separate of [{project:'elsewhere'},{profile:'other'},{environment:'new'}]){
    assert.equal((await reconcileWithAgent(next.batch,{...opts,...separate})).first,'agent')
  }
  process.env.FMP_PERSON='separate'
  assert.equal((await reconcileWithAgent(next.batch,opts)).first,'agent')
  for(const file of readdirSync(home,{recursive:true}).filter(x=>x.endsWith('.json'))){
    const text=readFileSync(join(home,file),'utf8')
    for(const row of sample.batch.expected)assert.ok(!text.includes(row.id))
  }
})
test('a malformed or duplicate model result is rejected and clean work can stay clean',async t=>{
  privateHome(t)
  const opts={project:'batch',environment:'local'}
  const wrong=[null,['a'],[...sample.issues,...sample.issues],sample.issues.slice(1)]
  for(const [i,output] of wrong.entries()){
    const res=await reconcileWithAgent(sample.batch,{...opts,profile:'v'+i,ask:async()=>output})
    assert.deepEqual(res.findings,sample.issues)
    assert.equal(res.attempts.length,2)
  }
  const r=await reconcileWithAgent(sample.batch,{...opts,profile:'v5',ask:async()=>sample.issues.slice().reverse()})
  assert.equal(r.attempts.length,1)
  assert.equal(r.first,'agent')
  await assert.rejects(reconcileWithAgent(sample.batch,{...opts,profile:'v6',ask:async()=>[],signal:AbortSignal.abort()}),/cancelled/)
})
test('installed checkup uses fresh processes without writing to the user store',t=>{
  const home=privateHome(t)
  const child=spawnSync(process.execPath,[cli,'checkup'],{encoding:'utf8'})
  assert.equal(child.status,0,child.stderr)
  const report=JSON.parse(child.stdout)
  assert.equal(report.passed,true)
  assert.deepEqual(report.newProcess.methods,['folded'])
  assert.equal(report.modelCalls,0)
  assert.equal(report.hostActivation,'untested')
  assert.deepEqual(readdirSync(home),[])
})
