// FMP · Frank Sharpe · MIT
import test from 'node:test'
import {contracts} from './contracts.mjs'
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
function observe(dir,args,input,profile='one'){
 const p=spawnSync(process.execPath,[cli,...args],{cwd:dir,env:{...process.env,FMP_HOME:join(dir,'memory'),FMP_HOST:profile,FMP_PERSON:'test',FMP_PROJECT:'test',FMP_PROFILE:profile},input:JSON.stringify(input),encoding:'utf8',timeout:12000})
 return {status:p.status,body:p.stdout?JSON.parse(p.stdout):null,stderr:p.stderr}
}

contracts(32,[
 "explicit source changes the lookup hint in a language-aware review",
 "unknown language has no guessed rule and no automatic editing",
 "source-bound evidence uses Blood and rejects stale or mismatched programs",
 "a lost correct result on a reserved input vetoes a speed win",
 "a single timing, absent controls or an unknown input is not proof",
 "combined cycle checks the work and identifies the next opportunity after success",
 "saving is explicit, crosses processes, and blocks stale work",
 "a batch error survives a successful field repair and keeps review open",
 "creative overlap and an unmeasured source change stay unresolved",
 "a real sequence is compared to its retained baseline, including a weak round"
],(t,i)=>{
 const dir=i>=5&&i<=7?temp(t):null
 return {
  adapt,cycle,job:()=>job,example:()=>example,
  concepts:()=>read('examples/originality.json'),
  rounds:()=>[1,2,3].map(n=>read('examples/rounds/'+n+'.json')),
  current:x=>observe(dir,['cycle'],x),save:x=>observe(dir,['cycle','--save'],x),
  pending:profile=>observe(dir,['pending'],undefined,profile)
 }
})

// These companion checks are conditional on a working Python executable.
function run(dir,args,input,status=0){
 const p=observe(dir,args,input)
 assert.equal(p.status,status,p.stderr)
 return p.body
}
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
