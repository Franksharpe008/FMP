import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {development} from '../skills/fmp/scripts/development.mjs'
import {fileURLToPath} from 'node:url'

function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'fmp-crew-')),root=join(dir,'work'),env={...process.env}
 t.after(()=>{process.env=env;rmSync(dir,{recursive:true,force:true})})
 mkdirSync(root)
 Object.assign(process.env,{FMP_HOME:join(dir,'memory'),GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:join(dir,'no-config')})
 const git=(...a)=>execFileSync('git',['-c','user.name=Test','-c','user.email=test@example.invalid','-c','core.hooksPath=/dev/null',...a],{cwd:root,encoding:'utf8'}).trim()
 const write=(f,b)=>writeFileSync(join(root,f),b)
 git('init','-qb','main')
 write('math.cjs','module.exports=x=>x')
 write('legacy.cjs',"require('node:assert').equal(require('./math.cjs')(0),0)")
 git('add','-A');git('commit','-qm','Baseline')
 const design={team:true,scope:'project',goal:'Double quantities',accept:['Double input','Keep zero'],choice:0,alternatives:['Multiply','Add twice']}
 const task={id:'double',outcome:'Double the number',files:['math.cjs'],tests:['new.cjs'],resources:['data'],check:'Two becomes four'}
 let revision=0
 const read=(...args)=>development(args,{},root)
 function send(op,body={}){
  const r=development(Array.isArray(op)?op:[op],{revision,...body},root)
  revision=r.revision;return r
 }
 const run=(phase,name,extra={})=>send(['run',phase,...(name?[name]:[]),'--',process.execPath,name?'new.cjs':'legacy.cjs'],extra)
 function begin(tasks=[task]){
  git('switch','-qc','work')
  send('design',design);send('plan',{tasks});send('approve',{by:'owner'});run('baseline')
 }
 return {git,write,root,design,task,read,send,run,begin}
}
import {readdirSync} from 'node:fs'
import {taskEvidence} from '../skills/fmp/scripts/engine.mjs'
test('Team receipts recheck task evidence through Blood after closure',t=>{

 const p=fixture(t);p.begin()
 p.write('new.cjs',"require('node:assert').equal(require('./math.cjs')(2),4,'wrong total')")
 assert.throws(()=>p.run('red','double',{signal:'wrong total'}),/Assign/)
 p.send('dispatch',{assignments:[{id:'double',by:'writer'}]})
 p.run('red','double',{signal:'wrong total'})
 p.write('math.cjs','module.exports=x=>x*2')
 p.run('green','double')
 for(const stage of ['spec','quality']){
  const x={id:'double',stage,pass:true,note:'Test reviewed',by:'independent'}
  assert.throws(()=>p.send('review',x),/review token/)
  p.send('review',{...x,token:p.read('board').active[0].token})
 }
 p.git('add','-A');p.git('commit','-qm','Repair')
 p.run('verify')
 assert.throws(()=>p.send('finish',{decision:'keep'}),/branch review/)
 const pkg=p.read('branch-packet')
 const review={by:'reviewer',token:pkg.token,pass:true,note:'Checked change against the complete brief'}
 assert.throws(()=>p.send('branch-review',{...review,by:'writer'}),/independent/)
 assert.throws(()=>p.send('branch-review',{...review,token:'wrong'}),/stale/i)
 p.send('branch-review',review)
 p.send('finish',{decision:'keep'})
 const receipt=p.read('handoff')
 const output=development(['verify-handoff'],receipt,p.root)
 assert.equal(output.decision,'accept_check')
 assert.equal(output.permission,false)
 assert.throws(()=>development(['verify-handoff'],{...receipt,permission:true},p.root),/Stale/)
 const d=join(process.env.FMP_HOME,'development-v1')
 const file=join(d,readdirSync(d).find(x=>x.endsWith('.json')))
 const raw=readFileSync(file)
 for(const update of [
  x=>{delete x.red},x=>x.red.exit=0,x=>x.green.exit=1,x=>x.red.command='other',
  x=>x.quality.by=x.worker,x=>x.spec.pass=false,x=>x.depends=['missing'],
  x=>x.confirm='outdated',x=>x.green.output='',x=>x.red.tests='changed'
 ]){
  const state=JSON.parse(raw)
  update(state.tasks[0]);writeFileSync(file,JSON.stringify(state))
  assert.throws(()=>p.read('handoff'),/Recheck task/)
  assert.throws(()=>development(['verify-handoff'],receipt,p.root),/Recheck task/)
  writeFileSync(file,raw)
 }
 assert.deepEqual(p.read('handoff'),receipt)
})
test('Blood checks reject missing or contradictory task facts',()=>{
 const good=[1,2,2,3,4,4,1,0,5,5,5,5,6,6,1,1]
 assert.equal(taskEvidence(good),'checked')
 for(let i=0;i<16;i++){
  const bad=good.slice();bad[i]=i===7?1:0
  assert.notEqual(taskEvidence(bad),'checked')
 }
 assert.throws(()=>taskEvidence(good.slice(1)))
})
