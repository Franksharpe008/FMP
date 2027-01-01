// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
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

contracts(22,[
 "separate clients and projects share only the intended context",
 "manual context, opt-in prompt context, no handoff to a tool hook",
 "minimal pending context carries the next step and keeps closed work closed",
 "new process starts with the verified correction and isolates project and person",
 "route preference is conditional, rechecked and invalidated after a miss",
 "pending-only attachment requires matching workspace and stays out of other projects",
 "restore exact missed work from current revision and refuse stale context"
],(t,id)=>{
 const {run,cwd,env}=fixture(t)
 if(id===4){
  const old=process.env.FMP_HOME
  process.env.FMP_HOME=env.FMP_HOME
  t.after(()=>{if(old==null)delete process.env.FMP_HOME;else process.env.FMP_HOME=old})
  return {adapt:async opts=>{
   const {adapt}=await import('../skills/fmp/scripts/adaptive.mjs')
   for(const s of opts.strategies)s.run=(i,event)=>({event:{...event,status:'completed'},answer:s.name})
   return adapt({...opts,verify:(i,r)=>i===r})
  }}
 }
 const app=join(cwd,'app')
 return {
  run:([cmd,input,over,bad,sub])=>run(cmd,input,over,bad,sub?app:cwd),
  mkdir:()=>mkdirSync(app)??null,cwd:()=>cwd,tmp:tmpdir,iso:n=>new Date(n).toISOString(),data:()=>data
 }
})
