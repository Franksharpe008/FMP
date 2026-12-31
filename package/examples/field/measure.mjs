// Local models only. Independent new requests. No access to a live project or user history.
import {casesFor,plan,request,advice} from './cases.mjs'
import {createHash} from 'node:crypto'
const stage=process.argv[2]
if(!Object.hasOwn(plan.stages,stage))throw Error('Choose calibration, validation or reserved')
const repeats=Number(process.argv[3]||1)
if(![1,2].includes(repeats))throw Error('Choose one or two repetitions')
const port=Number(process.env.FMP_TEST_PORT||11434)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local test port')
const base='http://127.0.0.1:'+port
const schema={type:'object',properties:{findings:{type:'array',items:{type:'string'}}},required:['findings'],additionalProperties:false}
const ids=(await (await fetch(base+'/api/tags',{redirect:'error',signal:AbortSignal.timeout(3500)})).json()).models
const selected=plan.models.map(model=>ids.find(m=>m.name===model))
if(!selected.every(m=>m&&m.digest))throw Error('Required local models unavailable')
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const deadline=performance.now()+1200000
async function score(model,sample,mode){
 const content=[request,mode==='guided'?advice:'',JSON.stringify(sample.batch)].filter(Boolean).join('\n')
 const t=performance.now()
 let packet
 try{
  const response=await fetch(base+'/api/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{'content-type':'application/json'},
   body:JSON.stringify({model,messages:[{role:'user',content}],format:schema,stream:false,think:false,options:{temperature:0,num_ctx:4096,num_predict:180,seed:17},keep_alive:'3m'})})
  packet=await response.json()
  if(!response.ok||!packet.done||packet.model!==model||packet.done_reason==='length')throw Error()
  const list=JSON.parse(packet.message.content).findings
  if(!Array.isArray(list)||list.some(x=>typeof x!=='string'))throw Error()
  const target=sample.issues.map(x=>x.join('|')).sort()
  const got=list.slice().sort()
  return {correct:JSON.stringify(got)===JSON.stringify(target),empty:got.length===0,received:got.length,
    count:target.length,missing:target.filter(x=>!got.includes(x)).length,extra:got.filter(x=>!target.includes(x)).length,
    ms:performance.now()-t,evalTokens:packet.eval_count,inputTokens:packet.prompt_eval_count,answerDigest:hash(got)}
 }catch{return {error:true,correct:false,ms:performance.now()-t}}
}
for(const [idx,m] of selected.entries()){
 let errors=0
 for(let r=0;r<repeats;r++)for(const n of plan.stages[stage])for(const [k,kind] of plan.presets.entries()){
  const sample=casesFor(kind,n)
  const row={stage,model:m.name,modelDigest:m.digest,kind,n,repeat:r,inputDigest:hash(sample.batch),order:(k+n+idx+r)%2?['guided','plain']:['plain','guided']}
  for(const mode of row.order){
   if(performance.now()>deadline||errors>=4)throw Error('Time or error budget reached')
   row[mode]=await score(m.name,sample,mode)
   errors=row[mode].error?errors+1:0
  }
  console.log(JSON.stringify(row))
 }
}
