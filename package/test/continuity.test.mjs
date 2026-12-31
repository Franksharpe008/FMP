import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,mkdirSync,chmodSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync,execFile} from 'node:child_process'
const cli=resolve('skills/fmp/scripts/fmp.mjs')
const data={goal:'Check final export',state:'paused',last:'Waveforms aligned',next:'Review the caption',mode:'reviewing',constraints:'Preserve cut'}
function fixture(t){
  const cwd=mkdtempSync(join(tmpdir(),'sessions-')),home=join(cwd,'memory')
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const env={...process.env,FMP_HOME:home,FMP_PERSON:'alex',FMP_PROJECT:'movie',FMP_HOST:'editor',FMP_MODEL:'lens',FMP_ATTACH_HANDOFF:'0'}
  const run=(command,input=null,over={},fail=false,dir=cwd)=>{
    const r=spawnSync(process.execPath,[cli,...command.split(' ')],{cwd:dir,env:{...env,...over},encoding:'utf8',input:typeof input==='string'?input:JSON.stringify(input)})
    if(fail){assert.notEqual(r.status,0);return r.stderr}
    assert.equal(r.status,0,r.stderr)
    return JSON.parse(r.stdout)
  }
  return {run,cwd,env,home}
}
test('separate clients and projects share only the intended context',t=>{
  const {run,cwd}=fixture(t)
  assert.equal(run('resume').work,null)
  run('preferences',{previous:null,data:{name:'A',preferences:'Brief updates'}})
  const first=run('checkpoint',{previous:null,data})
  mkdirSync(join(cwd,'app'))
  const other={FMP_HOST:'terminal',FMP_MODEL:'pen'}
  const saved=run('resume',null,other,false,join(cwd,'app'))
  assert.equal(saved.work.revision,first.revision)
  assert.equal(saved.work.savedAt,new Date(first.savedAt).toISOString())
  assert.equal(saved.work.model,'lens')
  assert.equal(saved.work.host,'editor')
  assert.deepEqual(saved.work.data,data)
  const b=run('resume',null,{FMP_PROJECT:'other'})
  assert.equal(b.work,null)
  assert.equal(b.person.data.preferences,'Brief updates')
  assert.deepEqual(run('resume',null,{FMP_PERSON:'different'}),{project:'movie',person:null,work:null})
  assert.equal(run('recent')[0].goal,data.goal)
  assert.deepEqual(run('recent',null,{FMP_PERSON:'different'}),[])
  const second=run('checkpoint',{previous:first.revision,data:{...data,state:'satisfied'}},other)
  assert.match(run('checkpoint',{previous:first.revision,data},{},true),/Stale/)
  assert.equal(run('resume').work.model,'pen')
  run('forget work',{previous:second.revision})
  assert.equal(run('resume').work.data,null)
  assert.deepEqual(run('recent'),[])
  assert.match(run('checkpoint',{previous:null,data},{},true),/Stale/)
})
test('race admits exactly one writer',async t=>{
  const {run,cwd,env}=fixture(t)
  const start=run('checkpoint',{previous:null,data})
  const submit=i=>new Promise(resolve=>{
    const p=execFile(process.execPath,[cli,'checkpoint'],{cwd,env},(e,out,err)=>resolve({ok:!e,err}))
    p.stdin.end(JSON.stringify({previous:start.revision,data:{...data,next:'Review '+i}}))
  })
  const results=await Promise.all([0,1,2,3].map(submit))
  assert.equal(results.filter(x=>x.ok).length,1)
  for(const x of results)if(!x.ok)assert.match(x.err,/busy|Stale/)
  assert.match(run('resume').work.data.next,/^Review [0-3]$/)
})
test('manual context, opt-in prompt context, no handoff to a tool hook',t=>{
  const {run,cwd}=fixture(t)
  run('checkpoint',{previous:null,data})
  assert.ok(run('start','resume').context.includes(data.next))
  const ev={cwd,prompt:'resume',hook_event_name:'UserPromptSubmit'}
  assert.ok(!JSON.stringify(run('hook',ev)).includes(data.next))
  assert.ok(JSON.stringify(run('hook',ev,{FMP_ATTACH_HANDOFF:'1'})).includes(data.next))
  assert.ok(!JSON.stringify(run('hook',{...ev,hook_event_name:'PreToolUse',tool_name:'Edit'},{FMP_ATTACH_HANDOFF:'1'})).includes(data.next))
})
test('private storage, invalid fields, old installs and corrupt records',t=>{
  const {run,home}=fixture(t)
  for(const extra of [{next:'password=example'},{transcript:'test'},{mode:'guessing'},{state:'oops'},{next:'a\nb'}]){
    run('checkpoint',{previous:null,data:{...data,...extra}},{},true)
  }
  run('checkpoint',{previous:null,data},{FMP_PROJECT:'../other'},true)
  mkdirSync(home)
  if(process.getuid){
    chmodSync(home,0o755)
    assert.equal(run('resume').work,null)
    assert.match(run('checkpoint',{previous:null,data},{},true),/private/)
    chmodSync(home,0o700)
  }
  run('checkpoint',{previous:null,data})
  const root=join(home,'continuity-v1'),dir=join(root,readdirSync(root)[0]),f=join(dir,readdirSync(dir)[0])
  writeFileSync(f,'{')
  assert.match(run('resume',null,{},true),/Unreadable/)
  run('checkpoint',{previous:null,data},{},true)
  assert.equal(readFileSync(f,'utf8'),'{')
})
test('minimal pending context carries the next step and keeps closed work closed',t=>{
  const {run}=fixture(t)
  assert.equal(run('pending'),null)
  let previous=null
  for(const state of ['active','paused','waiting','satisfied']){
    previous=run('checkpoint',{previous,data:{...data,state,question:'Which revision?'}}).revision
    const r=run('pending')
    assert.equal(r.revision,previous)
    assert.deepEqual(r.pending,['paused','active'].includes(state)?{next:data.next,constraints:data.constraints}:null)
    assert.equal(r.question,state==='waiting'?'Which revision?':undefined)
    assert.ok(!JSON.stringify(r).includes(data.last))
  }
})
test('new process starts with the verified correction and isolates project and person',t=>{
  const {run}=fixture(t)
  const names=['a.csv','d.CSV','c.csv.bak']
  const a=run('files',names)
  assert.deepEqual(a.matches,names.slice(0,2))
  assert.deepEqual(a.attempts,['literal','folded'])
  const b=run('files',['x.csv.old','spot.CsV','x.csv'],{FMP_HOST:'next'})
  assert.deepEqual(b.matches,['spot.CsV','x.csv'])
  assert.deepEqual(b.attempts,['folded'])
  for(const over of [{FMP_PROJECT:'elsewhere'},{FMP_PERSON:'other'}])assert.deepEqual(run('files',names,over).attempts,a.attempts)
  const practice=run('practice',null,{FMP_PROJECT:'new'})
  assert.deepEqual(practice.trials.map(x=>x.attempts.length),[2,1,1,1])
  assert.equal(run('resume').work,null)
})
test('route preference is conditional, rechecked and invalidated after a miss',async t=>{
  const {env}=fixture(t)
  const old=process.env.FMP_HOME
  process.env.FMP_HOME=env.FMP_HOME
  t.after(()=>{if(old==null)delete process.env.FMP_HOME;else process.env.FMP_HOME=old})
  const {adapt}=await import('../skills/fmp/scripts/adaptive.mjs')
  const scope={project:'movie',profile:'M',environment:'runtime',evaluator:'exact'}
  const strategies=['one','two'].map(name=>({name,tool:'check',readOnly:true,
    run:(i,event)=>({event:{...event,status:'completed'},answer:name})}))
  const opts={scope,family:'verify',version:'1',input:'two',strategies,verify:(i,r)=>i===r}
  assert.equal((await adapt(opts)).trace.length,2)
  assert.equal((await adapt(opts)).trace.length,1)
  for(const k of Object.keys(scope))assert.equal((await adapt({...opts,scope:{...scope,[k]:'other'}})).trace.length,2)
  assert.equal((await adapt({...opts,version:'2'})).trace.length,2)
  const failed=await adapt({...opts,input:'never'})
  assert.equal(failed.state,'unresolved')
  assert.equal(failed.adaptation.action,'reset')
  assert.equal((await adapt({...opts,input:'one'})).trace.length,1)
  await assert.rejects(adapt({...opts,strategies:[{...strategies[0],readOnly:false}]}),/read-only/)
})
test('pending-only attachment requires matching workspace and stays out of other projects',t=>{
  const {run,cwd}=fixture(t)
  run('checkpoint',{previous:null,data})
  const ev={cwd,prompt:'Where next?',hook_event_name:'UserPromptSubmit'}
  const scoped={FMP_ATTACH_HANDOFF:'pending',FMP_WORKSPACE:cwd}
  const msg=run('hook',ev,scoped).hookSpecificOutput.additionalContext
  assert.ok(msg.includes(data.next)&&!msg.includes(data.last))
  assert.ok(!JSON.stringify(run('hook',ev,{...scoped,FMP_WORKSPACE:tmpdir()})).includes(data.next))
  assert.ok(!JSON.stringify(run('hook',ev,{...scoped,FMP_PROJECT:'unrelated'})).includes(data.next))
})
test('restore exact missed work from current revision and refuse stale context',t=>{
  const {run}=fixture(t)
  const {revision}=run('checkpoint',{previous:null,data})
  const answer=run('verify-pending',{revision,next:'unknown'})
  assert.equal(answer.exact,false)
  assert.equal(answer.pending.next,data.next)
  assert.equal(answer.pending.constraints,data.constraints)
  assert.equal(run('verify-pending',{revision,...answer.pending}).exact,true)
  run('checkpoint',{previous:revision,data:{...data,next:'New step'}})
  assert.match(run('verify-pending',{revision,next:'unknown'},{},true),/changed/)
})
test('OpenCode attaches once for a bound model and root with an active prompt',async t=>{
  const {run,env,cwd}=fixture(t)
  const plugin=(await import('../skills/fmp/scripts/opencode.mjs')).default
  const vars={...env,FMP_NODE:process.execPath,FMP_CLI:cli,FMP_WORKSPACE:cwd,FMP_ALLOW_MODEL:'ollama/test',FMP_ATTACH_HANDOFF:'pending'}
  const saved=process.env
  process.env=vars
  t.after(()=>{process.env=saved})
  run('checkpoint',{previous:null,data})
  const hooks={},location={directory:cwd}
  await plugin.setup({location,session:{hook:(k,v)=>{hooks[k]=v}}})
  const event={sessionID:'test',system:[{text:'Base'}],model:{id:'test',providerID:'ollama'}}
  await hooks.context(event)
  assert.equal(event.system[0].text,'Base')
  await hooks.prompt({sessionID:'test',prompt:{parts:[{type:'text',text:'Resume'}]}})
  await hooks.context({...event,model:{...event.model,id:'else'}})
  location.directory=tmpdir()
  await hooks.context(event)
  assert.equal(event.system[0].text,'Base')
  location.directory=cwd
  await hooks.context(event);await hooks.context(event)
  assert.equal(event.system[0].text.split(data.next).length,2)
  assert.ok(!event.system[0].text.includes(data.last))
})
