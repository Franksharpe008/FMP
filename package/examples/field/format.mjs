// Secondary diagnostic. A fresh set of synthetic cases and a response with
// named fields instead of delimiter parsing. No answer key in either prompt.
import {advise} from '../../skills/fmp/scripts/advisor.mjs'
import {casesFor,plan,trialRows,message,codes} from './cases.mjs'
import {hash,models,packet,answerList} from '../local.mjs'
if(process.argv[2]!=='--local-models')throw Error('Opt in using --local-models')
const installed=await models(3000)
async function score(model,{batch,issues},mode){
 const ids=[...new Set([...batch.expected,...batch.returned].map(x=>x.id))].sort()
 const start=performance.now()
 const p=await packet(message(model,mode,JSON.stringify(batch),ids),25000)
 const ms=performance.now()-start
 if(p.done_reason==='length')return {ms,status:'truncated',correct:false}
 try{
  const findings=answerList(p)
  // Keep each crossing bounded. More rows than the entire answer key
  // cannot match, but preserve every valid duplicate in the report.
  const answer=[]
  for(let i=0;;i+=8192){
   const rows=findings.slice(i,i+8192)
   const part=mode==='string'?rows:rows.map(({code,id})=>({code,id}))
   const result=advise(535,JSON.stringify({mode,codes,ids,issues,findings:part}),1048576)
   if(!i&&rows.length===findings.length)return {ms,...result}
   answer.push(...result.answer)
   if(answer.length===findings.length)return {ms,status:'incorrect',answer:answer.sort(),correct:false}
  }
 }catch{return {ms,status:'shape',correct:false}}
}
for(const [i,model] of plan.models.entries()){
 const modelDigest=installed.find(m=>m.name===model).digest
 for(const {kind,n,seed,order} of trialRows('format',i)){
  const sample=casesFor(kind,n,seed)
  const row={model,modelDigest,kind,n,inputDigest:hash(sample.batch),order}
  for(const mode of row.order)row[mode]=await score(model,sample,mode)
  console.log(JSON.stringify(row))
 }
}
