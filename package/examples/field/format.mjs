// Secondary diagnostic. A fresh set of synthetic cases and a response with
// named fields instead of delimiter parsing. No answer key in either prompt.
import {casesFor,plan,trialRows,message,codes} from './cases.mjs'
import {createHash} from 'node:crypto'
if(process.argv[2]!=='--local-models')throw Error('Opt in using --local-models')
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const base='http://127.0.0.1:11434/api'
const installed=(await (await fetch(base+'/tags',{redirect:'error',signal:AbortSignal.timeout(3000)})).json()).models
const normalized=s=>s.map(x=>x.join('|')).sort()
async function score(model,{batch,issues},mode){
 const ids=[...new Set([...batch.expected,...batch.returned].map(x=>x.id))].sort()
 const start=performance.now()
 const resp=await fetch(base+'/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(25000),
   headers:{'content-type':'application/json'},body:JSON.stringify(message(model,mode,JSON.stringify(batch),ids))})
 const p=await resp.json()
 if(!resp.ok||p.model!==model||!p.done)throw Error('Incomplete local comparison')
 const ms=performance.now()-start
 const finish=(status,answer)=>({ms,status,answer,correct:status==='correct'})
 if(p.done_reason==='length')return finish('truncated')
 try{
  const rows=JSON.parse(p.message.content).findings
  if(!Array.isArray(rows))return finish('shape')
  const pairs=rows.map(x=>mode==='string'?x.split('|'):[x.code,x.id])
  if(pairs.some(x=>x.length!==2||!codes.includes(x[0])||!ids.includes(x[1])))return finish('shape')
  const got=normalized(pairs)
  return finish(hash(got)===hash(normalized(issues))?'correct':'incorrect',got)
 }catch{return finish('shape')}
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
