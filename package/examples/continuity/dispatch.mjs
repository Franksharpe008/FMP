// Local, bounded, opt-in. No user files. Independently scored decisions on fresh queues.
import {session,child} from '../session.mjs'
import assert from 'node:assert/strict'
import {adapt} from '../../skills/fmp/scripts/adaptive.mjs'
import {ready,verifyBatch} from '../../skills/fmp/scripts/ready.mjs'
import {packet} from '../local.mjs'
import {sample,plan} from '../field/cases.mjs'
const {models}=plan
const cases=sample(4,null)
if(!process.argv[2]){
 await session('fmp-dispatch-',dir=>{
  for(const model of models)for(const [i] of cases.entries())
    process.stdout.write(child(dir,import.meta.url,[model,i],95000,{FMP_PERSON:'pilot'}))
 })
}else{
 const model=process.argv[2],index=Number(process.argv[3])
 assert.ok(models.includes(model))
 const {kind,jobs,expected,assistedFirst}=cases[index]
 assert.deepEqual(ready(jobs),expected)
 const scope={project:'next-batch',profile:model,environment:'ollama',evaluator:'ready-v1'}
 const check=(q,b)=>verifyBatch(q,b)
 const local={name:'planner',tool:'local',readOnly:true,run:(q,r)=>({event:{...r,status:'completed'},answer:ready(q)})}
 const task={name:'model',tool:'ollama',readOnly:true,async run(q,r){
   const request=sample(7,{kind:'queue',model,input:JSON.stringify(q)})
   const reply=await packet(request,24000)
   return {event:{...r,status:'completed'},answer:JSON.parse(reply.message.content).batch}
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
 const [a,b]=assistedFirst?[await assisted(),await control(task)]:[await control(task),await assisted()]
 console.log(JSON.stringify({model,kind,localOnly,plain:assistedFirst?b:a,assisted:assistedFirst?a:b}))
}
