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
test('team mode protects the original branch and rejects a change of branch',t=>{
 const p=fixture(t)
 assert.throws(()=>p.send('design',p.design),/feature branch/)
 p.begin();p.git('switch','-qc','different')
 assert.throws(()=>p.read('board'),/branch changed/)
})
test('dispatch is atomic, disjoint and respects prerequisites',t=>{
 const p=fixture(t)
 const make=(id,resources=[],depends=[])=>({...p.task,id,files:[id+'.cjs'],tests:['test-'+id+'.cjs'],resources,depends})
 p.begin([p.task,make('blocked',['data']),make('other'),make('after',[],['double'])])
 const unit=(id,by)=>({id,by})
 const first=unit('double','one'),other=unit('other','two')
 assert.deepEqual(p.read('board').available,['double','other'])
 for(const assignments of [[first,unit('blocked','two')],[unit('after','one')],[first,unit('other','one')],[first,first]]){
  assert.throws(()=>p.send('dispatch',{assignments}))
  assert.equal(p.read('board').active.length,0)
 }
 const r=p.send('dispatch',{assignments:[first,other]})
 assert.equal(r.packets.length,2);assert.equal(r.packets[0].revision,r.revision)
 assert.deepEqual(r.packets[0].task.files,['math.cjs'])
 assert.throws(()=>p.send('dispatch',{revision:0,assignments:[first]}),/Stale/)
})
test('whole branch requires independent review bound to current commits and files',t=>{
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
 p.git('commit','--allow-empty','-qm','New HEAD')
 assert.throws(()=>development(['verify-handoff'],receipt,p.root),/stale/i)
})
test('isolated team connectors export without changing existing settings',t=>{
 const p=fixture(t),dest=join(p.root,'team')
 const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
 const invoke=()=>execFileSync(process.execPath,[cli,'team','export',dest],{encoding:'utf8',stdio:'pipe'})
 const meta=JSON.parse(invoke())
 assert.equal(meta.activated,false)
 assert.throws(invoke)
 assert.ok(readFileSync(join(dest,'skills/fmp-team/SKILL.md'),'utf8').includes('branch-review'))
})

import {gather} from '../skills/fmp/scripts/worker-pool.mjs'
test('parallel proposal collector binds each reply to its assigned task without applying results',async t=>{
 const p=fixture(t)
 p.begin([p.task,{...p.task,id:'second',files:['other.cjs'],tests:['test2.cjs'],resources:[]}])
 const row=p.send('dispatch',{assignments:[{id:'double',by:'a'},{id:'second',by:'b'}]})
 const req={revision:row.revision,ids:['double','second']}
 const script="const x=JSON.parse(require('fs').readFileSync(0));console.log(JSON.stringify({token:x.token,status:'proposal',note:JSON.stringify([process.cwd(),x.packet.task.files,x.permission,process.env.FMP_HOME??null])}))"
 const start=p.read('board')
 const call=s=>gather(['gather','--',process.execPath,'-e',s],req,p.root)
 const data=await call(script)
 assert.equal(data.state,'review')
 const infos=data.results.map(r=>JSON.parse(r.note))
 assert.notEqual(infos[0][0],infos[1][0]);assert.deepEqual(infos.map(q=>q[1]),[['math.cjs'],['other.cjs']])
 assert.ok(infos.every(q=>q[2]===false&&q[3]===null))
 assert.equal(data.permission,false)
 assert.equal((await call(script.replace('token:x.token','token:0'))).state,'hold')
 assert.equal((await call(script.replace("'proposal'","'blocked'"))).state,'hold')
 assert.deepEqual(p.read('board'),start)
 await assert.rejects(()=>gather(['gather','--','relative'],req,p.root))
 await assert.rejects(()=>gather(['gather','--',process.execPath],{...req,revision:0},p.root))
})

test('failed branch review blocks dependent work, preserves unrelated approval and requires a real change',t=>{
 const p=fixture(t)
 const items=[p.task,...['after','separate'].map(id=>({...p.task,id,files:[id+'.cjs'],tests:[id+'-test.cjs'],resources:[],depends:id==='after'?['double']:[]}))]
 p.begin(items)
 function check(item,phase){
  return p.send(['run',phase,item.id,'--',process.execPath,item.tests[0]],{signal:'wrong total'})
 }
 function review(item){
  for(const stage of ['spec','quality']){
   const token=p.read('board').active.find(r=>r.id===item.id).token
   p.send('review',{stage,token,id:item.id,by:'observer',pass:true,note:'Checked task'})
  }
 }
 for(const item of items){
  const f=item.files[0]
  p.send('dispatch',{assignments:[{id:item.id,by:'author-'+item.id}]})
  p.write(item.tests[0],"require('node:assert').equal(require('node:fs').existsSync('"+f+"')?require('./"+f+"')(2):0,4,'wrong total')")
  check(item,'red')
  p.write(f,'module.exports=x=>x*2')
  check(item,'green')
  review(item)
 }
 function finishChecks(){
  p.git('add','-A');p.git('commit','-qm','Branch changes')
  for(const item of items)check(item,'confirm')
  p.run('verify')
  return p.read('branch-packet')
 }
 const pkt=finishChecks()
 assert.ok(pkt.patch.includes('module.exports=x=>x*2'))
 p.send('branch-review',{id:'double',by:'approver',token:pkt.token,pass:false,note:'Avoid multiplication on the current interface'})
 const b=p.read('board')
 assert.deepEqual(b.done,['separate'])
 assert.deepEqual(b.blocked,['after'])
 assert.deepEqual(b.active.map(x=>x.id),['double'])
 assert.throws(()=>p.read('packet','after'),/not ready/)
 const feedback={reproduction:'Review issue',cause:'Wrong approach',experiment:'Add inputs'}
 p.send('debug',{id:'double',...feedback})
 assert.throws(()=>check(items[0],'green'),/feedback/)
 p.write('math.cjs','module.exports=x=>x+x')
 check(items[0],'green');review(items[0])
 p.send('debug',{id:'after',...feedback})
 check(items[1],'green');review(items[1])
 const fixed=finishChecks()
 assert.notEqual(fixed.token,pkt.token)
 const response={by:'approver',pass:true,note:'Correction verified'}
 assert.throws(()=>p.send('branch-review',{...response,token:pkt.token}),/Stale/)
 p.send('branch-review',{...response,token:fixed.token})
 assert.ok(development(['verify-handoff'],p.read('handoff'),p.root).matched)
})
