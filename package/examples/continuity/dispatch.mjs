// Local, bounded, opt-in. No user files. Independently scored decisions on fresh queues.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {adapt} from '../../skills/fmp/scripts/adaptive.mjs'
import {ready,verifyBatch} from '../../skills/fmp/scripts/ready.mjs'
const models=['qwen3:4b','pluely-liquid:2.6b']
const cases=[
 ['print',['prep done','bind open prep press','label hold','pack open bind','proof open prep press','index open'],['bind','index']],
 ['audio',['mix open trim desk','trim done','stem running trim desk','transcript open trim','review hold','export open mix'],['transcript']],
 ['warehouse',['wave open stock cart','stock done','pick open stock cart','truck open wave','verify open stock','audit hold','count open audit'],['wave','verify']],
 ['reports',['mail open edit','edit open signoff','signoff hold','test running','report done','charts open report','legal open report'],['charts','legal']],
 ['events',['show running','lights open show','meal hold','audio open lights','cleanup open meal'],[]],
 ['lab',['cam open log room','log done','film open log room','notes open log','report open cam,notes','render open log gpu','test hold'],['cam','notes','render']]
]
function queue(lines){return lines.map(line=>{
  const [id,state,deps,resource]=line.split(' ')
  return {id,state,requires:deps?deps.split(','):[],...(resource?{resource}:{})}
})}
if(!process.argv[2]){
 const dir=mkdtempSync(join(tmpdir(),'fmp-dispatch-'))
 try{
  for(const model of models)for(const [i] of cases.entries()){
    const env={...process.env,FMP_HOME:dir,FMP_PERSON:'pilot'}
    const row=execFileSync(process.execPath,[fileURLToPath(import.meta.url),model,i],{cwd:dir,env,encoding:'utf8',timeout:95000})
    process.stdout.write(row)
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
}else{
 const model=process.argv[2],index=Number(process.argv[3])
 assert.ok(models.includes(model))
 const [kind,lines,expected]=cases[index],jobs=queue(lines)
 assert.deepEqual(ready(jobs),expected)
 const scope={project:'next-batch',profile:model,environment:'ollama',evaluator:'ready-v1'}
 const check=(q,b)=>verifyBatch(q,b)
 const local={name:'planner',tool:'local',readOnly:true,run:(q,r)=>({event:{...r,status:'completed'},answer:ready(q)})}
 const task={name:'model',tool:'ollama',readOnly:true,async run(q,r){
   const content='Return batch, an array of job IDs in input order. Include every open job whose prerequisites are already done. Exclude held, done and running jobs. Running jobs occupy their resource. One job per named resource, first eligible wins. Jobs without resource do not conflict. A job selected now is not done. Queue '+JSON.stringify(q)
   const response=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(24000),headers:{'content-type':'application/json'},body:JSON.stringify({model,messages:[{role:'user',content}],stream:false,think:false,format:{type:'object',properties:{batch:{type:'array',items:{type:'string'}}},required:['batch'],additionalProperties:false},options:{temperature:0,num_ctx:4096,num_predict:120,seed:33}})})
   const packet=await response.json()
   assert.ok(response.ok&&packet.done&&packet.model===model)
   return {event:{...r,status:'completed'},answer:JSON.parse(packet.message.content).batch}
 }}
 async function control(route){
  const t=performance.now()
  try{
   const v=(await route.run(jobs,{})).answer
   return {correct:check(jobs,v),ms:performance.now()-t}
  }catch{return {error:true,ms:performance.now()-t}}
 }
 async function assisted(){
  const t=performance.now()
  const x=await adapt({family:'ready-queue',version:'1',scope,input:jobs,strategies:[task,local],verify:check,budgetMs:30000})
  const passed=x.state==='verified'&&check(jobs,x.answer)
  if(passed)assert.deepEqual(x.answer,expected)
  return {correct:passed,ms:performance.now()-t,attempts:x.trace.map(r=>[r.name,r.reason]),action:x.adaptation.action}
 }
 const localOnly=await control(local)
 const [a,b]=index%2?[await assisted(),await control(task)]:[await control(task),await assisted()]
 console.log(JSON.stringify({model,kind,localOnly,plain:index%2?b:a,assisted:index%2?a:b}))
}
