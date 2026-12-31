// FMP · Frank Sharpe · MIT
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,rmSync,cpSync} from 'node:fs'
import {adapt} from '../skills/fmp/scripts/adapt.mjs'
import {cycle} from '../skills/fmp/scripts/cycle.mjs'
const root=fileURLToPath(new URL('../',import.meta.url)),cli=join(root,'skills/fmp/scripts/fmp.mjs')
const read=x=>JSON.parse(readFileSync(join(root,x),'utf8'))
const job=read('examples/adapt/lookup.json'),example=read('examples/resolve/cycle.json')
function temp(t){
 const dir=mkdtempSync(join(tmpdir(),'FMP local check '))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 return dir
}
function run(dir,args,input,status=0,profile='one'){
 const p=spawnSync(process.execPath,[cli,...args],{cwd:dir,env:{...process.env,FMP_HOME:join(dir,'memory'),FMP_HOST:profile,FMP_PERSON:'test',FMP_PROJECT:'test',FMP_PROFILE:profile},input:JSON.stringify(input),encoding:'utf8',timeout:12000})
 assert.equal(p.status,status,p.stderr)
 return p.stdout?JSON.parse(p.stdout):null
}
function evidence(){
 const e=adapt(job)
 function c(n){return {id:'case'+n,input:n,expected:n,runs:Array.from({length:3},()=>({before:n,after:n,beforeMs:80,afterMs:5}))}}
 return {...job,evidence:{language:'python',sourceId:e.before.id,candidateId:e.after.id,cases:[1,2,3].map(c),fresh:c(4)}}
}
test('explicit source changes the lookup hint in a language-aware review',()=>{
 const r=adapt(job)
 assert.equal(r.before.signal,'possible repeated lookup')
 assert.equal(r.after.signal,'index present')
 assert.equal(r.eligible,false)
 assert.equal(adapt({...job,source:'# for k in keys if k in a'}).before.signal,'no matching pattern')
})
test('unknown language has no guessed rule and no automatic editing',()=>{
 const r=adapt({language:'novel',source:'for x in keys if x in a'})
 assert.equal(r.before.signal,'unknown');assert.equal(r.automaticEdits,false)
 assert.throws(()=>adapt({language:'python',source:'x'.repeat(65537)}))
})
test('source-bound evidence uses Blood and rejects stale or mismatched programs',()=>{
 const x=evidence()
 assert.equal(adapt(x).eligible,true)
 for(const k of ['source','candidate','language'])assert.throws(()=>adapt({...x,[k]:x[k]+'z'}))
})
test('a lost correct result on a reserved input vetoes a speed win',()=>{
 const x=evidence()
 x.evidence.fresh.runs[0].after=0
 assert.equal(adapt(x).eligible,false)
 x.evidence.fresh=x.evidence.cases[0]
 assert.throws(()=>adapt(x))
})
test('a single timing, absent controls or an unknown input is not proof',()=>{
 const x=evidence()
 x.evidence.cases[0].runs.pop()
 assert.throws(()=>adapt(x));assert.throws(()=>adapt({...job,command:'never'}))
})
test('combined cycle checks the work and identifies the next opportunity after success',t=>{
 const dir=temp(t),r=run(dir,['cycle'],example)
 assert.equal(r.saved,null);assert.equal(r.result.inspiration.directions.length,3)
 assert.deepEqual(r.result.checked.kept,['prices','frames'])
 assert.deepEqual(r.result.checked.repaired,['files','stale'])
 assert.equal(r.result.batch.state,'clean')
 assert.match(r.next,/fresh/)
 assert.equal(run(dir,['pending']),null)
})
test('saving is explicit, crosses processes, and blocks stale work',t=>{
 const dir=temp(t),j={...example,previous:null}
 const r=run(dir,['cycle','--save'],j)
 const p=run(dir,['pending'],undefined,0,'two')
 assert.equal(p.pending.next,r.next);assert.equal(p.revision,r.saved.revision)
 run(dir,['cycle','--save'],j,1)
 assert.equal(run(dir,['pending']).revision,p.revision)
})
test('a batch error survives a successful field repair and keeps review open',t=>{
 const j=structuredClone(example);j.batch.returned.pop()
 const r=run(temp(t),['cycle'],j,2)
 assert.equal(r.state,'review');assert.match(r.next,/batch/)
})
test('creative overlap and an unmeasured source change stay unresolved',()=>{
 const r=cycle({...example,concepts:read('examples/originality.json'),adaptation:job})
 assert.equal(r.state,'review');assert.equal(r.gaps.length,2)
 assert.throws(()=>cycle({goal:'Unspecified'}))
})
test('a real sequence is compared to its retained baseline, including a weak round',()=>{
 const r=cycle({goal:'Check Orbit motion.',trials:[1,2,3].map(n=>read('examples/rounds/'+n+'.json'))})
 assert.equal(r.result.iterations.rounds.length,3)
 assert.ok(r.result.iterations.rounds.some(x=>!x.keep))
})
const python=spawnSync(process.env.FMP_PYTHON||'python3',['-V']).status===0
test('Roll Call identifies a missing, duplicate and changed run, then accepts corrected input',{skip:!python},t=>{
 const work=temp(t)
 const args=name=>['roll-call','check',join(root,'examples/field/expected.csv'),join(root,'examples/field/'+name+'.csv'),'--expected-key','id','--actual-key','id','--expected-revision','run','--actual-revision','run','--json']
 assert.deepEqual(run(work,args('returned'),undefined,1).counts,{duplicate:1,missing:1,changed:1})
 assert.equal(run(work,args('corrected')).verdict,'covered')
})
test('Scratch That checks a protected customer and distinguishes a corrected subtotal',{skip:!python},t=>{
 const d=temp(t)
 cpSync(join(root,'skills/fmp/companions/scratch-that/assets/two-customers'),d,{recursive:true})
 const args=['scratch-that','plan.json','--json']
 assert.equal(run(d,args,undefined,1).counts.fail,1)
 const text=join(d,'summary.txt')
 writeFileSync(text,readFileSync(text,'utf8').replace('400.00','364.00'))
 assert.equal(run(d,args).counts.pass,7)
 const csv=join(d,'order.csv')
 writeFileSync(csv,readFileSync(csv,'utf8').replace('Pine,Setup,50','Pine,Setup,45.50'))
 assert.equal(run(d,args,undefined,1).counts.fail,1)
})
