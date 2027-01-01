// Frank Sharpe · MIT. Isolated local comparison. Only invented labels reach Ollama.
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {sample} from '../field/cases.mjs'
const dir=mkdtempSync(join(tmpdir(),'fmp-learning-'))
const cli=fileURLToPath(new URL('../../skills/fmp/scripts/fmp.mjs',import.meta.url))
const source='qwen3:4b',target='pluely-liquid:2.6b'
const spec=JSON.parse(readFileSync(new URL('labels.json',import.meta.url)))
function run(model,command,data,arg){
 return JSON.parse(execFileSync(process.execPath,[cli,command,...(arg?[arg]:[])],{cwd:dir,env:{...process.env,FMP_PERSON:'probe',FMP_HOME:dir,FMP_PROJECT:'catalog',FMP_PROFILE:model},input:JSON.stringify(data),encoding:'utf8',timeout:8000}))
}
async function ask(model,input,program){
 const request=sample(7,{kind:'labels',model,input:JSON.stringify(input),program})
 const t=performance.now()
 try{
  const r=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(18000),headers:{'content-type':'application/json'},body:JSON.stringify(request)})
  const o=await r.json()
  if(!r.ok||o.model!==model||!o.done||o.done_reason==='length')throw Error()
  const result=JSON.parse(o.message.content)
  if(!Array.isArray(result.labels))throw Error()
  return {labels:result.labels,ms:performance.now()-t}
 }catch{return {error:true,ms:performance.now()-t}}
}
try{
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
}finally{rmSync(dir,{recursive:true,force:true})}
