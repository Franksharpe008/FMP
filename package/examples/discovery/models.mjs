// Frank Sharpe · MIT. Isolated local comparison. Only invented labels reach Ollama.
import {readFileSync} from 'node:fs'
import {session,child} from '../session.mjs'
import assert from 'node:assert/strict'
import {packet,answerList} from '../local.mjs'
import {sample,plan} from '../field/cases.mjs'
const cli=new URL('../../skills/fmp/scripts/fmp.mjs',import.meta.url)
const [source,target]=plan.models
const spec=JSON.parse(readFileSync(new URL('labels.json',import.meta.url)))
async function ask(model,input,program){
 const request=sample(7,{kind:'labels',model,input:JSON.stringify(input),program})
 const t=performance.now()
 try{
  const labels=answerList(await packet(request,18000),'labels')
  return {labels,ms:performance.now()-t}
 }catch{return {error:true,ms:performance.now()-t}}
}
await session('fmp-learning-',async dir=>{
 function run(model,command,data,arg){
  const scope={FMP_PERSON:'probe',FMP_PROJECT:'catalog',FMP_PROFILE:model}
  return JSON.parse(child(dir,cli,[command,...(arg?[arg]:[])],8000,scope,JSON.stringify(data)))
 }
 const start=run(source,'research',spec)
 let status
 for(let i=0;i<60;i++){
  await new Promise(resolve=>setTimeout(resolve,50))
  status=run(source,'status',{},start.job)
  if(status.state!=='queued')break
 }
 assert.ok(status?.result?.stored)
 const first=status.result
 const {transfer:validation,blind}=sample(6,{family:spec.family,version:spec.version,fromProfile:source})
 const transfer=run(target,'discover',validation)
 assert.ok(transfer.imported&&transfer.stored)
 const extension=JSON.parse(readFileSync(new URL('extension.json',import.meta.url)))
 const update=run(source,'discover',extension)
 assert.ok(update.stored)
 console.log(JSON.stringify({first,transfer,update}))
 for(const model of [source,target]){
  const program=model===source?first.program:transfer.program
  for(const [i,{row,plainFirst}] of blind.entries()){
   const a=await ask(model,row.input,plainFirst?null:program)
   const b=await ask(model,row.input,plainFirst?program:null)
   const [plain,guided]=plainFirst?[a,b]:[b,a]
   const t=performance.now()
   const actual=run(model,'apply',{family:spec.family,version:spec.version,...row})
   const match=result=>JSON.stringify(result.labels)===JSON.stringify(row.expected)
   const score=result=>({correct:match(result),error:!!result.error,ms:result.ms})
   console.log(JSON.stringify({model,i,plain:score(plain),guided:score(guided),local:{verified:actual.verified&&match({labels:actual.answer}),ms:performance.now()-t}}))
  }
 }
})
