// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fixture,domains} from '../skills/fmp/scripts/cases.mjs'
import {assess,select,brief,digest} from '../skills/fmp/scripts/engine.mjs'
const command=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
function lab(t){
  const base=mkdtempSync(join(tmpdir(),"fmp lab's "))
  t.after(()=>rmSync(base,{recursive:true,force:true}))
  const project=join(base,'alpha'), other=join(base,'beta'), store=join(base,'cache')
  for(const p of [project,other])mkdirSync(join(p,'.git'),{recursive:true})
  const run=(args,input='',opts={})=>{
    const r=spawnSync(process.execPath,[command,...args],{cwd:opts.cwd||project,encoding:'utf8',
      input,env:{...process.env,FMP_PROFILE:opts.profile??'default',FMP_HOME:store,CODEX_HOME:join(base,'host'),
        FMP_PERSON:opts.person??'local',FMP_PROJECT:opts.alias??'',FMP_ATTACH_HANDOFF:'0'}})
    if (opts.bad){assert.notEqual(r.status,0); return r.stderr}
    assert.equal(r.status,0,r.stderr)
    return JSON.parse(r.stdout)
  }
  const save=c=>{
    writeFileSync(join(project,'cases.json'),JSON.stringify(c))
    const review=run(['review','cases.json'])
    return run(['adopt','cases.json',review.approval])
  }
  return {base,project,other,store,run,save}
}
test('the packaged Blood engine is offline with no host imports',()=>{
  const mod=new WebAssembly.Module(readFileSync(new URL('../skills/fmp/scripts/engine.wasm',import.meta.url)))
  assert.deepEqual(WebAssembly.Module.imports(mod),[])
})
test('hook installation preserves all existing settings and detaches only an exact match',t=>{
  const {project,run}=lab(t)
  for(const host of ['codex','claude']){
    const out=run(['attach',host,'--project'])
    const cfg=JSON.parse(readFileSync(out.file))
    const cmd=cfg.hooks.UserPromptSubmit[0].hooks[0].command
    const r=spawnSync('/bin/sh',['-c',cmd],{cwd:project,env:{...process.env,FMP_HOME:join(project,'store')},input:JSON.stringify({prompt:'help',cwd:project,hook_event_name:'UserPromptSubmit'}),encoding:'utf8'})
    assert.equal(JSON.parse(r.stdout).hookSpecificOutput.hookEventName,'UserPromptSubmit')
    run(['detach',host,'--project'])
    assert.equal(existsSync(out.file),false)
    writeFileSync(out.file,'{"userSettings":true}')
    for(const op of ['attach','detach'])run([op,host,'--project'],'',{bad:true})
    assert.equal(readFileSync(out.file,'utf8'),'{"userSettings":true}')
  }
  assert.deepEqual(run(['hook'],'bad event'),{})
})
test('user setup and tool context stay advisory, changed vault notes stop firing',t=>{
  const {base,other,store,run}=lab(t)
  const {file}=run(['attach','codex','--user'])
  assert.equal(file,join(base,'host','hooks.json'))
  const cfg=JSON.parse(readFileSync(file,'utf8'))
  assert.deepEqual(Object.keys(cfg.hooks),['UserPromptSubmit','PreToolUse'])
  run(['detach','codex','--user'])
  assert.ok(!existsSync(file))
  const note=join(base,'approved.md'),card=assess(fixture('coding'))
  const md='Private text\n<!-- FMP record -->\n'+JSON.stringify(card)+'\n<!-- end record -->'
  mkdirSync(store)
  writeFileSync(note,md)
  writeFileSync(join(store,'library.json'),JSON.stringify([{file:note,digest:digest(md)}]))
  assert.equal(run(['start'],'import files',{cwd:other}).match,'coding')
  const ev={hook_event_name:'PreToolUse',tool_name:'Bash',tool_input:{command:'import files'}}
  const result=run(['hook'],JSON.stringify(ev)).hookSpecificOutput
  assert.deepEqual(Object.keys(result),['hookEventName','additionalContext'])
  assert.match(result.additionalContext,/CSV/)
  assert.doesNotMatch(result.additionalContext,/Private text/)
  writeFileSync(note,md+' changed')
  assert.equal(run(['library']).status,'review needed')
  assert.equal(run(['start'],'import files').match,null)
})
test('repository hints expose only recognized file types',t=>{
  const {run,project}=lab(t)
  writeFileSync(join(project,'private-marker.rs'),'sensitive fixture')
  writeFileSync(join(project,'package.blood'),'example only')
  const map=run(['scan'])
  assert.ok(map.languages.includes('Rust')&&map.stacks.includes('Blood'))
  assert.doesNotMatch(JSON.stringify(map),/marker|sensitive/)
})

contracts(21,[
 ...Object.keys(domains).map(name=>name+' paired score and fourth input'),
 "no match across profiles or unrelated tasks",
 "unsupported, incomplete and duplicate evidence stays out",
 "same accuracy needs repeated speed gains; one lost case always vetoes",
 "object field order ignored, array order and string types preserved",
 "fresh hook process reloads approved project only, retains no prompts or case data",
 "only an explicit shared alias carries an approved check across directories",
 "mutated files cannot be approved with an earlier review",
 "stable under repeated invocations and fresh strings",
 "webinar wording transfers across singular and plural without double-counting",
 "reserved inputs can veto a gain but cannot inflate the base score"
],(t,i)=>{
 const api={assess,fixture,name:i=>Object.keys(domains)[i],select:a=>select(...a),brief,
  domain:n=>({ask:domains[n].ask,fourth:domains[n].inputs[3]}),
  before:([n,x])=>domains[n].before(x),after:([n,x])=>domains[n].after(x)}
 if(i<7||i>9)return api
 const {run,save,project,other,store}=lab(t)
 return {...api,save,exists:()=>existsSync(store),
  sub:()=>{const path=join(project,'sub');mkdirSync(path);return path},
  history:()=>readFileSync(join(store,readdirSync(store)[0],'history.json'),'utf8'),
  write:([file,c])=>writeFileSync(join(project,file),JSON.stringify(c))??null,
  run:([args,input='',opts={}])=>run(args,input,{...opts,cwd:opts.other?other:project})}
})
