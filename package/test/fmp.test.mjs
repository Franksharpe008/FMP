// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import assert from 'node:assert/strict'
import {realpathSync,mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join,resolve,sep} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fixture,domains} from '../skills/fmp/scripts/cases.mjs'
import {assess,select,brief,digest} from '../skills/fmp/scripts/engine.mjs'
const command=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
function lab(t){
  const base=realpathSync(mkdtempSync(join(tmpdir(),"fmp lab's ")))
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
  return {base,project,store,save,run:([args,input='',opts={}])=>run(args,input,{...opts,cwd:opts.other?other:project})}
}
contracts(53,[
 "the packaged Blood engine is offline with no host imports",
 "hook installation preserves all existing settings and detaches only an exact match",
 "user setup and tool context stay advisory, changed vault notes stop firing",
 "repository hints expose only recognized file types"
],(t,i)=>{
 if(!i)return {imports:()=>WebAssembly.Module.imports(new WebAssembly.Module(readFileSync(new URL('../skills/fmp/scripts/engine.wasm',import.meta.url))))}
 const {base,project,store,run}=lab(t)
 const local=file=>{assert(resolve(file).startsWith(base+sep));return file}
 const read=file=>readFileSync(local(file),'utf8')
 return {run,read,digest,fixture,card:x=>JSON.stringify(assess(x)),exists:file=>existsSync(local(file)),
  path:([root,file])=>join({project,base,store}[root],file),mkdir:()=>mkdirSync(store)??null,
  write:([file,data])=>writeFileSync(local(file),data)??null,
  hook:host=>{
   const {file}=run([['attach',host,'--project']])
   const cmd=JSON.parse(read(file)).hooks.UserPromptSubmit[0].hooks[0].command
   const r=spawnSync('/bin/sh',['-c',cmd],{cwd:project,env:{...process.env,FMP_HOME:join(project,'store')},
    input:JSON.stringify({prompt:'help',cwd:project,hook_event_name:'UserPromptSubmit'}),encoding:'utf8'})
   return {file,reply:JSON.parse(r.stdout)}
  }}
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
 const {run,save,project,store}=lab(t)
 return {...api,save,exists:()=>existsSync(store),
  sub:()=>{const path=join(project,'sub');mkdirSync(path);return path},
  history:()=>readFileSync(join(store,readdirSync(store)[0],'history.json'),'utf8'),
  write:([file,c])=>writeFileSync(join(project,file),JSON.stringify(c))??null,
  run}
})
