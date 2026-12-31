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
for(const [name,d] of Object.entries(domains)){
  test(name+' paired score and fourth input',()=>{
    const c=assess(fixture(name))
    assert.equal(c.evidence.before,1)
    assert.equal(c.evidence.after,3)
    assert.equal(select(d.ask,[c]).id,name)
    const [input,expected]=d.inputs[3]
    assert.notEqual(d.before(input),expected)
    assert.equal(d.after(input),expected)
  })
}
test('no match across profiles or unrelated tasks',()=>{
  const c=assess({...fixture('coding'),profile:'model-a'})
  assert.equal(select('import CSV files',[c]),null)
  assert.equal(select('import CSV files',[c],'model-b'),null)
  assert.equal(select('import import import',[c],'model-a'),null)
  assert.equal(select('IMPORT the files',[c],'model-a').id,'coding')
  assert.ok(!brief(null).includes(c.lesson))
})
test('unsupported, incomplete and duplicate evidence stays out',()=>{
  const a=fixture('coding');a.cases.pop();assert.equal(assess(a).eligible,false)
  const b=fixture('coding');b.cases[1].input=b.cases[0].input;assert.throws(()=>assess(b))
  const c=fixture('coding');c.cases[1].runs=[];assert.throws(()=>assess(c))
  const d=fixture('coding');delete d.cases[0].runs[0].after;assert.throws(()=>assess(d))
  const e=fixture('coding');e.cases[0].runs[0].after=-1;assert.equal(assess(e).decision,'unresolved error')
  const f=fixture('coding');f.tags=['import','import'];assert.throws(()=>assess(f))
})
test('same accuracy needs repeated speed gains; one lost case always vetoes',()=>{
  const c=fixture('animation')
  for(const x of c.cases) x.runs=[{before:x.expected,after:x.expected,beforeMs:100,afterMs:71}]
  assert.equal(assess(c).eligible,false)
  for(const x of c.cases) x.runs=Array.from({length:3},()=>({...x.runs[0]}))
  assert.equal(assess(c).decision,'speed improved')
  c.cases[0].runs[0].afterMs=86
  c.cases[1].runs[1].afterMs=99
  assert.equal(assess(c).eligible,false)
  c.cases[2].runs[2].after=999
  assert.equal(assess(c).decision,'regression')
})
test('object field order ignored, array order and string types preserved',()=>{
  const c=fixture('animation')
  c.cases[0].expected={a:[1,2],b:1}
  c.cases[0].runs[0].after={b:1,a:[1,2]}
  assert.equal(assess(c).eligible,true)
  c.cases[0].runs[0].after.a.reverse()
  assert.equal(assess(c).eligible,false)
  c.cases[0].runs[0].after.a=['1',2]
  assert.equal(assess(c).eligible,false)
})
test('fresh hook process reloads approved project only, retains no prompts or case data',t=>{
  const {project,other,store,run,save}=lab(t)
  const raw='shipment orders sensitive-fixture-764'
  assert.equal(run(['start'],raw).match,null)
  assert.equal(existsSync(store),false)
  const c=fixture('business')
  c.cases[0].input.push('marker-225')
  save(c)
  mkdirSync(join(project,'sub'))
  const r=run(['hook'],JSON.stringify({hook_event_name:'UserPromptSubmit',cwd:join(project,'sub'),prompt:raw}))
  assert.ok(r.hookSpecificOutput.additionalContext.includes(c.lesson))
  assert.equal(run(['start'],raw,{cwd:other}).match,null)
  const stored=readFileSync(join(store,readdirSync(store)[0],'history.json'),'utf8')
  assert.doesNotMatch(stored,/fixture-764|marker-225/)
  run(['retire','business']);assert.equal(run(['start'],raw).match,null)
  run(['revert','business']);assert.equal(run(['start'],raw).match,'business')
})
test('only an explicit shared alias carries an approved check across directories',t=>{
  const {project,other,run}=lab(t)
  const c=fixture('business'),prompt='shipment orders'
  writeFileSync(join(project,'review.json'),JSON.stringify(c))
  const opts={alias:'shared-shift',person:'lead'}
  const {approval}=run(['review','review.json'],'',opts)
  run(['adopt','review.json',approval],'',opts)
  const elsewhere={...opts,cwd:other}
  assert.equal(run(['start'],prompt,elsewhere).match,'business')
  for(const different of [{person:'guest'},{alias:'shift-b'},{alias:''},{profile:'another'}]){
    assert.equal(run(['start'],prompt,{...elsewhere,...different}).match,null)
  }
})
test('mutated files cannot be approved with an earlier review',t=>{
  const {project,run}=lab(t)
  const c=fixture('coding')
  writeFileSync(join(project,'x.json'),JSON.stringify(c))
  const {approval}=run(['review','x.json'])
  c.lesson='A different proposed correction.'
  writeFileSync(join(project,'x.json'),JSON.stringify(c))
  run(['adopt','x.json',approval],'',{bad:true})
  assert.deepEqual(run(['list']),[])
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
test('stable under repeated invocations and fresh strings',()=>{
  const c=assess(fixture('coding'))
  for(let i=0;i<1000;i++) assert.equal(select('files import '+i,[c])?.id,'coding')
})
test('webinar wording transfers across singular and plural without double-counting',()=>{
  for(const tags of [['webinar','exports','export','recordings','mp4'],['webinar','exports','mp4']]){
    const c=assess({...fixture('coding'),tags})
    assert.ok(select("Prepare this week’s webinar exports for review.",[c]))
    assert.ok(select('Export all webinar videos',[c]))
    assert.equal(select('Export exports export',[c]),null)
  }
})
test('reserved inputs can veto a gain but cannot inflate the base score',()=>{
  const trial=fixture('coding')
  trial.fresh={id:'reserved',input:['x.csv'],expected:1,runs:[{before:1,after:0}]}
  assert.equal(assess(trial).decision,'fresh check failed')
  trial.fresh.runs[0].after=1
  assert.equal(assess(trial).evidence.cases,3)
  assert.equal(assess(trial).evidence.freshPassed,true)
  for(const c of [...trial.cases,trial.fresh])c.runs=Array.from({length:3},()=>({before:c.expected,after:c.expected,beforeMs:1,afterMs:.5}))
  assert.equal(assess(trial).decision,'speed improved')
  trial.fresh.runs[1].afterMs=2.1
  assert.equal(assess(trial).eligible,false)
  trial.fresh.input=trial.cases[0].input
  assert.throws(()=>assess(trial))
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
