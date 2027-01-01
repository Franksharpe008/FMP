// Local models only. Independent new requests. No access to a live project or user history.
import {casesFor,plan,trialRows,message,grade} from './cases.mjs'
import {createHash} from 'node:crypto'
const stage=process.argv[2]
if(!Object.hasOwn(plan.stages,stage))throw Error('Choose calibration, validation or reserved')
const repeats=Number(process.argv[3]||1)
if(![1,2].includes(repeats))throw Error('Choose one or two repetitions')
const port=Number(process.env.FMP_TEST_PORT||11434)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local test port')
const base='http://127.0.0.1:'+port
const ids=(await (await fetch(base+'/api/tags',{redirect:'error',signal:AbortSignal.timeout(3500)})).json()).models
const selected=plan.models.map(model=>ids.find(m=>m.name===model))
if(!selected.every(m=>m&&m.digest))throw Error('Required local models unavailable')
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const deadline=performance.now()+1200000
async function score(model,sample,mode){
 const request=message(model,mode,JSON.stringify(sample.batch))
 const t=performance.now()
 let packet
 try{
  const response=await fetch(base+'/api/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{'content-type':'application/json'},
   body:JSON.stringify(request)})
  packet=await response.json()
  if(!response.ok||!packet.done||packet.model!==model||packet.done_reason==='length')throw Error()
  const list=JSON.parse(packet.message.content).findings
  if(!Array.isArray(list)||list.some(x=>typeof x!=='string'))throw Error()
  const got=list.slice().sort()
  return {...grade(sample.issues,got),
    ms:performance.now()-t,evalTokens:packet.eval_count,inputTokens:packet.prompt_eval_count,answerDigest:hash(got)}
 }catch{return {error:true,correct:false,ms:performance.now()-t}}
}
for(const [idx,m] of selected.entries()){
 let errors=0
 for(let r=0;r<repeats;r++)for(const {kind,n,seed,order} of trialRows(stage,idx,r)){
  const sample=casesFor(kind,n,seed)
  const row={stage,model:m.name,modelDigest:m.digest,kind,n,repeat:r,inputDigest:hash(sample.batch),order}
  for(const mode of row.order){
   if(performance.now()>deadline||errors>=4)throw Error('Time or error budget reached')
   row[mode]=await score(m.name,sample,mode)
   errors=row[mode].error?errors+1:0
  }
  console.log(JSON.stringify(row))
 }
}
