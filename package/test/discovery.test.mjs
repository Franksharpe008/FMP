import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {transform} from '../skills/fmp/scripts/discovery.mjs'
const cli=resolve('skills/fmp/scripts/fmp.mjs')
const fixture=name=>JSON.parse(readFileSync('examples/discovery/'+name+'.json'))
const spec=fixture('labels'),extension=fixture('extension')
const sample={family:spec.family,version:'v1',input:['ABC ', 'AbC','',' z'],expected:['abc','z']}
const source='first',target='second'
function session(t){
 const root=mkdtempSync(join(tmpdir(),'method-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const run=(cmd,body,model=source,extra={},error=false)=>{
  const options={env:{...process.env,FMP_PERSON:'synthetic',FMP_PROJECT:'lab',FMP_PROFILE:model,FMP_HOME:root,...extra},cwd:root,input:typeof body==='string'?body:JSON.stringify(body),encoding:'utf8',timeout:6000}
  const args=[cli,...cmd.split(' ')]
  if(error){
   const out=spawnSync(process.execPath,args,options);assert.notEqual(out.status,0);return out.stderr
  }
  const out=execFileSync(process.execPath,args,options)
  return cmd==='prepare'?out:JSON.parse(out)
 }
 return {run,root}
}
test('synthesize a method, find an open edge case after success and seed a later revision',t=>{
 const {run}=session(t)
 const r=run('discover',spec)
 assert.equal(r.stored,true)
 assert.equal(r.evidence.blood,'accuracy improved')
 assert.equal(r.probes.reduce((s,x)=>s+x.trials,0),18)
 assert.ok(r.openQuestion)
 assert.notDeepEqual(r.openQuestion.current,r.openQuestion.alternative)
 const x=run('apply',sample)
 assert.equal(x.verified,true)
 const later=run('discover',extension)
 assert.equal(later.stored,true)
 assert.ok(later.search.withPrior<later.search.fromScratch)
 assert.equal(later.evidence.passed,2)
})
test('no arbitrary operations, repeated inputs, holdout leakage or property violations',t=>{
 const {run}=session(t)
 assert.throws(()=>transform(['x'],['constructor']))
 assert.throws(()=>transform(['x'],['__proto__']))
 assert.throws(()=>transform(['x'],Array(9).fill('trim')))
 assert.match(run('discover',{...spec,holdout:[...spec.holdout,spec.examples[0]]},source,{},true),/distinct/)
 const bad=structuredClone(spec)
 bad.holdout[1].expected=['impossible']
 assert.equal(run('discover',bad).stored,false)
 const prop=run('discover',{...spec,checks:['keep-count']})
 assert.equal(prop.stored,false)
 assert.ok(prop.probes[0].failed)
 run('apply',sample,source,{},true)
})
test('a passing but redundant baseline can be simplified without a speed claim',t=>{
 const {run}=session(t)
 const baseline=['lower','trim','trim','nonempty','unique','unique']
 const r=run('discover',{...spec,baseline})
 assert.equal(r.evidence.beforePassed,3)
 assert.equal(r.stored,true)
 assert.ok(r.program.length<baseline.length)
 assert.equal(r.evidence.blood,'no proven gain')
})
test('independent profile trial, no automatic trust, immediate retirement on a fresh miss',t=>{
 const {run,root}=session(t)
 assert.ok(run('discover',spec).stored)
 run('apply',sample,target,{},true)
 run('apply',sample,source,{FMP_PROJECT:'second'},true)
 run('apply',sample,source,{FMP_PERSON:'second'},true)
 assert.match(run('discover',{...spec,fromProfile:source},target,{},true),/independent/)
 const second=structuredClone(spec)
 second.fromProfile=source
 for(const row of [...second.examples,...second.holdout]){row.input.push('NEW');row.expected.push('new')}
 const negative=structuredClone(second)
 negative.holdout[0].expected=['wrong']
 assert.equal(run('discover',negative,target).stored,false)
 assert.equal(run('discover',second,target).stored,true)
 const trial=run('apply',{...sample,expected:undefined},target)
 assert.equal(trial.verified,false)
 assert.equal(run('apply',{...sample,expected:['changed']},target).retired,true)
 run('apply',sample,target,{},true)
 assert.equal(run('apply',sample,source).verified,true)
 const stored=readdirSync(root,{recursive:true}).filter(n=>n.endsWith('.json')).map(n=>readFileSync(join(root,n),'utf8')).join('')
 assert.ok(!stored.includes('SunSET')&&!stored.includes('Moss'))
})
test('revised confirmed preferences invalidate reuse and constrain new search',t=>{
 const {run}=session(t)
 run('discover',spec)
 const data={name:'Editor',preferences:'Keep original case.',preserve:'case',style:'brief'}
 const a=run('preferences',{previous:null,data})
 run('apply',sample,source,{},true)
 assert.match(run('prepare','current task'),/brief responses/)
 assert.equal(run('discover',spec).stored,false)
 run('preferences',{previous:a.revision,data:{...data,style:'detailed',preserve:'order'}})
 assert.match(run('prepare','current task'),/detailed responses/)
 assert.equal(run('discover',spec).stored,true)
 assert.equal(run('discover',extension).stored,false)
})
test('bounded background discovery, challenge and closed-project stop',async t=>{
 const {run}=session(t)
 const job=run('research',spec)
 let r
 for(let i=0;i<40;i++){
   await new Promise(ok=>setTimeout(ok,50))
   r=run('status '+job.job,{})
   if(r.state!=='queued')break
 }
 assert.equal(r.state,'finished')
 assert.equal(r.result.stored,true)
 assert.equal(run('challenge',{...sample,checks:['keep-count']}).passed,false)
 run('status '+job.job,{},target,{},true)
 run('checkpoint',{previous:null,data:{state:'satisfied',goal:'organize',last:'done',next:'none'}})
 assert.match(run('discover',spec,source,{},true),/satisfied/)
})
test('an unseen correction withdraws the old program and relearns with new controls',t=>{
 const {run}=session(t)
 const first=run('discover',spec)
 const issue=first.openQuestion
 assert.ok(issue)
 const revision={family:spec.family,version:spec.version,input:issue.input,expected:issue.alternative}
 assert.equal(run('apply',revision).retired,true)
 const updated={...spec,examples:[...spec.examples,...spec.holdout,{input:issue.input,expected:issue.alternative}],
   holdout:[{input:[' JADE    Green','Jade Green',''],expected:['jade green']},{input:['   aqua ','Azure  Sea'],expected:['aqua','azure sea']}]}
 const recheck=run('discover',updated)
 assert.equal(recheck.stored,true)
 assert.equal(run('apply',{...sample,input:[' a  b ', 'A B','b'],expected:['a b','b']}).verified,true)
 const changed=structuredClone(updated)
 changed.examples[0].expected=['wrong']
 assert.match(run('discover',changed,source,{},true),/verified expected answer changed/)
})
test('an explicit prior can guide normal discovery without running a second comparison',t=>{
 const {run}=session(t)
 run('discover',spec)
 const r=run('discover',{...extension,compareSearch:false})
 assert.equal(r.stored,true)
 assert.equal(r.search,undefined)
 assert.ok(r.evaluated<100)
 run('discover',{...spec,family:undefined},source,{},true)
})
function independentTransfer(marker){
 const next=structuredClone(spec)
 next.fromProfile=source
 for(const row of [...next.examples,...next.holdout]){
   row.input.push(marker.toUpperCase())
   row.expected.push(marker)
 }
 return next
}
test('a fresh counterexample on the original stops its imported copy',t=>{
 const {run}=session(t)
 assert.ok(run('discover',spec).stored)
 const second=independentTransfer('azure')
 assert.ok(run('discover',second,target).stored)
 assert.equal(run('apply',sample,target).verified,true)
 const correction={...sample,input:['A  B','a b'],expected:['a b']}
 assert.equal(run('apply',correction,source).retired,true)
 assert.match(run('apply',sample,target,{},true),/No active method|recheck/i)
 assert.match(run('challenge',{...sample,checks:['unique']},target,{},true),/No current method|recheck/i)
 assert.match(run('discover',second,target,{},true),/No active original/)
})
test('an imported method pauses when its source disappears, even across a new CLI process',t=>{
 const {run,root}=session(t)
 assert.ok(run('discover',spec).stored)
 const first=readdirSync(root,{recursive:true}).find(x=>x.endsWith('.json'))
 assert.ok(run('discover',independentTransfer('new'),target).stored)
 rmSync(join(root,first))
 assert.match(run('apply',sample,target,{},true),/No active method/)
 assert.equal(run('discover',spec,source).stored,true)
 assert.match(run('apply',sample,target,{},true),/No active method/)
 const stale=run('discover',independentTransfer('new'),target)
 assert.equal(stale.stored,false)
 assert.match(stale.reason,/new reserved examples/)
 assert.equal(run('discover',independentTransfer('fresh'),target).stored,true)
 assert.equal(run('apply',sample,target).verified,true)
})
test('a missing transfer source is reported before invalid property names',t=>{
 const {run}=session(t)
 assert.match(run('discover',{...spec,fromProfile:source,checks:['unknown']},target,{},true),/No active original/)
})
