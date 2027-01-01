// First Motion Protocol · Frank Sharpe · MIT
import {isolated,caseNames,checked} from './contracts.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync,existsSync,readdirSync} from 'node:fs'
import {join,resolve,sep} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fixture,domains} from '../skills/fmp/scripts/cases.mjs'
import {assess,select,brief,digest} from '../skills/fmp/scripts/engine.mjs'
function lab({cwd:base,home:store,env,call}){
  const project=join(base,'alpha'),other=join(base,'beta')
  env.CODEX_HOME=join(base,'host')
  for(const p of [project,other])mkdirSync(join(p,'.git'),{recursive:true})
  const run=(args,input='',opts={})=>{
    const over={FMP_PROFILE:opts.profile??env.FMP_PROFILE,FMP_PERSON:opts.person??env.FMP_PERSON,FMP_PROJECT:opts.alias??env.FMP_PROJECT}
    return checked(call(args,input,over,opts.other?other:project),opts.bad)
  }
  return {base,project,store,run:a=>run(...a)}
}
isolated(53,(space,i)=>{
 if(!i)return {imports:()=>WebAssembly.Module.imports(new WebAssembly.Module(readFileSync(new URL('../skills/fmp/scripts/engine.wasm',import.meta.url))))}
 const {base,project,store,run}=lab(space)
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

assert.deepEqual(caseNames(21).slice(0,3),Object.keys(domains).map(name=>name+' paired score and fourth input'))
isolated(21,(space,i)=>{
 const api={assess,fixture,name:i=>Object.keys(domains)[i],select:a=>select(...a),brief,
  domain:n=>({ask:domains[n].ask,fourth:domains[n].inputs[3]}),
  before:([n,x])=>domains[n].before(x),after:([n,x])=>domains[n].after(x)}
 if(i<7||i>9)return api
 const {run,project,store}=lab(space)
 return {...api,exists:()=>existsSync(store),
  sub:()=>{const path=join(project,'sub');mkdirSync(path);return path},
  history:()=>readFileSync(join(store,readdirSync(store)[0],'history.json'),'utf8'),
  write:([file,c])=>writeFileSync(join(project,file),JSON.stringify(c))??null,
  run}
})
