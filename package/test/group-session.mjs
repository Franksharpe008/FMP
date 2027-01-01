// Frank Sharpe · MIT · Real child processes with deterministic interruption points.
import {worktree,cli,samples,journal} from './worktree-fixture.mjs'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {join} from 'node:path'
import fs from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {snapshot,sessionOperation} from '../skills/fmp/scripts/dev-workspace.mjs'
export function readers(root){
 const plain=()=>snapshot(root)
 return {plain,fast:()=>sessionOperation(plain,true)}
}
const node=process.execPath
const names=['price','shipping']
export function groupSession({suite,group:mode,settings,bare},i,t){
 const race=mode==='baseline',stream=mode==='stream'
 assert(['normal','prestart','fast','stream','baseline'].includes(mode))
 const {base,cwd,git,opts,write,save,after}=worktree(t,'work',bare)
 Object.assign(opts.env,settings,{FMP_FORCE_GIT_CLI:process.env.FMP_FORCE_GIT_CLI||'0'})
 for(const name of names)write(name+'.cjs','module.exports=0')
 const change=samples(cwd,suite)
 if(stream)change('initial')
 const gate=(suffix,signal='')=>`const fs=require('node:fs')
 fs.writeFileSync('../started${suffix}','${signal}')
 const until=Date.now()+8000
 while(!fs.existsSync('../resume')){
  if(Date.now()>until)process.exit(2)
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5)
 };
`
 if(race)write('base.cjs',gate('','ok'))
 save('fixture')
 const baseline=[node,race?'base.cjs':'--version']
 const readOnly=names.map(k=>[node,k+'-test.cjs'])
 const policy={commands:[baseline,...readOnly],readOnly,parallel:2}
 const proc=spawn(node,[cli,'dev','session',JSON.stringify(policy)],opts)
 after.push(()=>{proc.stdin.end();proc.kill()})
 const stdout=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
 const progress=[]
 createInterface({input:proc.stderr}).on('line',v=>{if(v.startsWith('{'))progress.push(JSON.parse(v))})
 async function send({args,input}){
  proc.stdin.write(JSON.stringify({args,input})+'\n')
  const row=await stdout.next()
  assert.ok(!row.done)
  return JSON.parse(row.value)
 }
 let pending
 return {
   begin:()=>({node,baseline,readOnly}),
   send,
   started:()=>fs.existsSync(join(base,'started')),
   async pause(request){
    pending=send(request)
    const ready=race?()=>fs.existsSync(join(base,'started')):()=>names.every(k=>fs.existsSync(join(base,'started-'+k)))
    for(let i=0;i<(race?400:300);i++){
     if(ready())return race?ready():progress
     await wait(10)
    }
    return race&&ready()
   },
   scripts:paused=>{
    for(const k of names){
     const start=paused?gate('-'+k):''
     write(k+'-test.cjs',start+"require('node:assert/strict').equal(require('./"+k+".cjs'),1,'"+k+" failure')")
    }
    return true
   },
   events:()=>progress,
   write:([id,value])=>{
    assert(names.includes(id)&&[1,2].includes(value))
    write(id+'.cjs','module.exports='+value)
    return true
   },
   park:input=>JSON.parse(execFileSync(node,[cli,'dev','park'],{...opts,input:JSON.stringify(input)})),
   commit:message=>git('commit','--allow-empty','-qm',message??'new head'),
   journal:owner=>{
    const file=journal(opts.env.FMP_HOME)
    const data=JSON.parse(fs.readFileSync(file))
    if(owner){data.approver=owner;fs.writeFileSync(file,JSON.stringify(data))}
    return data
   },
   branch:create=>create?git('switch','-qc','new-branch'):git('switch','-q','work'),
   change,
   retry:()=>{write('price.cjs','module.exports=1;');return true},
   ...readers(cwd),
   files:op=>{
    if(op!=='stream')return change(op)
    const old={...process.env}
    t.after(()=>{process.env=old})
    Object.assign(process.env,{FMP_FAST_GROUPS:'1',FMP_OVERLAP_CHECKS:'1',FMP_STREAM_CHECKS:'1'})
    return true
   },
   resume:()=>{write('../resume','ok');return pending}
  }
 }
