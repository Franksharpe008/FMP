import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'
import {improve} from '../skills/fmp/scripts/dev-improve.mjs'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const scope={model:'a',version:'v1',environment:'qa',project:'x',evaluator:'e'}
function fixture(t){
 const dir=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'fmp-coach-')))
 const project=path.join(dir,'project')
 fs.mkdirSync(project)
 execFileSync('git',['init','-q'],{cwd:project})
 const saved=process.env.FMP_HOME
 process.env.FMP_HOME=path.join(dir,'private')
 t.after(()=>{if(saved===undefined)delete process.env.FMP_HOME;else process.env.FMP_HOME=saved;fs.rmSync(dir,{force:true,recursive:true})})
 function send(op,x={}){return improve(op,{scope,...x},project)}
 const tasks=(start=0)=>Array.from({length:4},(_,i)=>({id:'t'+(i+start),input:stamp([i+start]),fresh:!!(i%2)}))
 const begin={token:null,tasks:tasks(),incumbent:'v1',candidate:'v2',goal:55}
 const event=(v,state='verified')=>({id:v.task.id,input:v.task.input,state,ms:100,token:v.token})
 const record=(v,state)=>send('record',event(v,state))
 const before=v=>tasks().map(({id,input},i)=>({id,input,ms:130,scope:v.scope,version:'v1',state:i===1?'syntax':'verified'}))
 return {send,begin,tasks,project,event,record,before}
}
test('fresh process resumes and stale commands cannot overwrite a round',t=>{
 const {send,begin,event,project}=fixture(t)
 const run=(op,q)=>JSON.parse(execFileSync(process.execPath,[cli,'dev','improve',op],{cwd:project,input:JSON.stringify({scope,...q})}))
 const v=run('begin',begin)
 const next=run('record',event(v,'wrong-behavior'))
 assert.equal(run('status',{}).token,next.token)
 assert.equal(next.tactic.method,'caller')
 assert.throws(()=>send('record',event(v)))
 assert.throws(()=>send('status',{scope:{...scope,model:'different'}}))
 assert.equal(next.permission,false)
})
test('hold partial evidence or wrong order and separate recoveries',t=>{
 const {send,begin,event,record,before}=fixture(t)
 const a=send('begin',begin)
 assert.throws(()=>send('record',{...event(a),id:'t3'}))
 assert.throws(()=>send('close',{token:a.token,baseline:before(a)}))
 let v=record(a,'regression')
 v=record(record(record(v)))
 assert.equal(v.action,'challenge')
 assert.equal(v.tactic.method,'compatibility')
 assert.throws(()=>record(v))
 assert.throws(()=>send('close',{token:v.token,baseline:before(v)}))
 v=send('recover',event(v))
 assert.equal(v.firstPass,3);assert.equal(v.recovered,1)
 const end=send('close',{token:v.token,baseline:before(v)})
 assert.equal(end.decision.retained,'v1')
 assert.equal(end.decision.nextGoal,55)
})
test('a verified winner becomes the floor and reserved cases cannot be reused',t=>{
 const {send,begin,record,before,tasks}=fixture(t)
 let v=send('begin',begin)
 for(let i=0;i<4;i++)v=record(v)
 const end=send('close',{token:v.token,baseline:before(v)})
 assert.equal(end.decision.promoted,true)
 assert.equal(end.decision.nextGoal,100)
 const q={...begin,token:end.token,incumbent:'v2',candidate:'v3',goal:100}
 assert.throws(()=>send('begin',q))
 assert.throws(()=>send('begin',{...q,tasks:tasks(4),goal:99}))
 assert.throws(()=>send('begin',{...q,tasks:tasks(4),incumbent:'v1'}))
 const next=send('begin',{...q,tasks:tasks(4)})
 assert.equal(next.round,2);assert.equal(next.previous.firstPass,4)
})
test('unverified changes only inform a new trial',t=>{
 const {send,begin,record,tasks}=fixture(t)
 let v=send('begin',begin)
 v=record(v,'wrong-behavior')
 const end=send('close',{token:v.token,baseline:null})
 assert.equal(end.decision.promoted,false)
 const next=send('begin',{...begin,tasks:tasks(4),token:end.token})
 assert.equal(next.tactic.method,'caller')
 assert.equal(next.incumbent,'v1')
})
for(const reason of ['interrupted','stale'])test('halt and retain prior work after '+reason,t=>{
 const {send,record,begin}=fixture(t)
 const v=record(send('begin',begin),reason)
 assert.equal(v.action,'hold')
 assert.equal(v.task,null)
 assert.equal(send('close',{token:v.token,baseline:null}).decision.retained,'v1')
})
test('two concurrent writers cannot both record',async t=>{
 const {send,begin,event,project}=fixture(t)
 const v=send('begin',begin)
 const {spawn}=await import('node:child_process')
 const attempt=()=>new Promise((resolve,reject)=>{
   const child=spawn(process.execPath,[cli,'dev','improve','record'],{cwd:project,stdio:['pipe','ignore','ignore']})
   child.once('error',reject);child.on('close',resolve)
   child.stdin.end(JSON.stringify({scope,...event(v)}))
 })
 const codes=await Promise.all([attempt(),attempt()])
 assert.equal(codes.filter(x=>x===0).length,1)
 assert.equal(send('status').firstPass,1)
})
