// Local models only. Independent new requests. No access to a live project or user history.
import {casesFor,plan,trialRows,message,grade} from './cases.mjs'
import {hash,models,packet,answerList} from '../local.mjs'
const stage=process.argv[2]
if(!Object.hasOwn(plan.stages,stage))throw Error('Choose calibration, validation or reserved')
const repeats=Number(process.argv[3]||1)
if(![1,2].includes(repeats))throw Error('Choose one or two repetitions')
const port=Number(process.env.FMP_TEST_PORT||11434)
const ids=await models(3500,port)
const selected=plan.models.map(model=>ids.find(m=>m.name===model))
if(!selected.every(m=>m&&m.digest))throw Error('Required local models unavailable')
const deadline=performance.now()+1200000
async function score(model,sample,mode){
 const request=message(model,mode,JSON.stringify(sample.batch))
 const t=performance.now()
 try{
  const result=await packet(request,20000,port)
  const list=answerList(result)
  if(list.some(x=>typeof x!=='string'))throw Error()
  const got=list.slice().sort()
  return {...grade(sample.issues,got),
    ms:performance.now()-t,evalTokens:result.eval_count,inputTokens:result.prompt_eval_count,answerDigest:hash(got)}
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
