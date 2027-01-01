// Explicit local model experiment. No personal prompts or production data.
import {advise} from '../skills/fmp/scripts/advisor.mjs'
import {chat} from './local.mjs'
import {domains} from '../skills/fmp/scripts/cases.mjs'
import {assess,select,brief,profile} from '../skills/fmp/scripts/engine.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const model=profile(process.argv[2]||'qwen3:4b')
const dir=process.argv[3]||'measurements'
mkdirSync(dir,{recursive:true})
async function run(prompt, context='') {
  const request=advise(462,JSON.stringify({model,prompt,context}))
  const start=performance.now()
  const response=await chat(request,90000)
  if(!response.ok) throw Error('Local inference failed: '+response.status+' '+(await response.text()).slice(0,160))
  const body=await response.json(), text=body.message.content.trim()
  let answer='invalid'
  try { const o=JSON.parse(text); if(Number.isSafeInteger(o.answer) && Object.keys(o).length===1)answer=o.answer } catch {}
  return {answer,ms:+(performance.now()-start).toFixed(2)}
}
await run('Answer 1.')
for(const [domain,d] of Object.entries(domains)){
  const trial={id:domain,tags:d.tags,lesson:d.lesson,profile:model,cases:[]}
  const {prompts,cases,reserved}=advise(634,JSON.stringify({ask:d.ask,inputs:d.inputs,challenge:brief(trial)}))
  const answers=[]
  for(const args of prompts)answers.push(await run(...args))
  trial.cases=advise(635,JSON.stringify({cases,answers}))
  const {input,expected,prompt:q}=reserved
  const card=assess(trial)
  const picked=select(q,[card],model)
  const assisted=await run(q,brief(picked)), original=await run(q)
  const holdout={input,expected,used:picked?.id??null,original,assisted}
  const stem=dir+'/'+model.replaceAll(':','-')+'-'+domain
  writeFileSync(stem+'.json',JSON.stringify(trial,null,2)+'\n',{flag:'wx'})
  writeFileSync(stem+'-holdout.json',JSON.stringify(holdout,null,2)+'\n',{flag:'wx'})
  console.log(model,domain,card.evidence,holdout.assisted.answer,holdout.original.answer)
}
