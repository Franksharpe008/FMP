// Explicit local model experiment. No personal prompts or production data.
import {domains} from '../skills/fmp/scripts/cases.mjs'
import {assess,select,brief,profile} from '../skills/fmp/scripts/engine.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const model=profile(process.argv[2]||'qwen3:4b')
const dir=process.argv[3]||'measurements'
mkdirSync(dir,{recursive:true})
async function run(prompt, context='') {
  const messages=context?[{role:'system',content:context}]:[]
  messages.push({role:'user',content:prompt+'\nReturn JSON with the integer in the answer field. /no_think'})
  const start=performance.now()
  const response=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',redirect:'error',
    signal:AbortSignal.timeout(90000),headers:{'content-type':'application/json'},
    body:JSON.stringify({model,stream:false,think:false,format:{type:"object",properties:{answer:{type:"integer"}},required:["answer"],additionalProperties:false},messages,options:{temperature:0,num_ctx:2048,num_predict:40,seed:47}})})
  if(!response.ok) throw Error('Local inference failed: '+response.status+' '+(await response.text()).slice(0,160))
  const body=await response.json(), text=body.message.content.trim()
  let answer='invalid'
  try { const o=JSON.parse(text); if(Number.isSafeInteger(o.answer) && Object.keys(o).length===1)answer=o.answer } catch {}
  return {answer,ms:+(performance.now()-start).toFixed(2)}
}
await run('Answer 1.')
for(const [domain,d] of Object.entries(domains)){
  const trial={id:domain,tags:d.tags,lesson:d.lesson,profile:model,cases:[]}
  const ask=input=>d.ask.replace(/Output just an integer\./,'').replace('Return only','Calculate')+'\n'+JSON.stringify(input)
  const challenge=brief(trial)
  for(const [i,[input,expected]] of d.inputs.slice(0,3).entries()){
    const q=ask(input)
    const first=await run(q,i%2?challenge:'')
    const second=await run(q,i%2?'':challenge)
    const [b,a]=i%2?[second,first]:[first,second]
    trial.cases.push({id:'case-'+i,input,expected,runs:[{before:b.answer,after:a.answer,beforeMs:b.ms,afterMs:a.ms}]})
  }
  const card=assess(trial)
  const [input,expected]=d.inputs[3], q=ask(input)
  const picked=select(q,[card],model)
  const assisted=await run(q,brief(picked)), original=await run(q)
  const holdout={input,expected,used:picked?.id??null,original,assisted}
  const stem=dir+'/'+model.replaceAll(':','-')+'-'+domain
  writeFileSync(stem+'.json',JSON.stringify(trial,null,2)+'\n',{flag:'wx'})
  writeFileSync(stem+'-holdout.json',JSON.stringify(holdout,null,2)+'\n',{flag:'wx'})
  console.log(model,domain,card.evidence,holdout.assisted.answer,holdout.original.answer)
}
