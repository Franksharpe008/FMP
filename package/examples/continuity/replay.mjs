// Frank Sharpe · MIT · local Ollama only. Synthetic inputs, isolated state.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {adapt} from '../../skills/fmp/scripts/adaptive.mjs'
import {resume,pending,saveCheckpoint} from '../../skills/fmp/scripts/continuity.mjs'
import {stableJSON} from '../../skills/fmp/scripts/engine.mjs'
import {sample} from '../field/cases.mjs'
const model='qwen3:4b'
if(!process.argv[2]){
  const dir=mkdtempSync(join(tmpdir(),'fmp-session-'))
  try{
    for(const {done,total,locked} of sample(5,null)){
      const args=[fileURLToPath(import.meta.url),done,total,locked]
      const env={...process.env,FMP_HOME:dir,FMP_PERSON:'test',FMP_PROJECT:'clip',FMP_HOST:'local',FMP_MODEL:model}
      const result=JSON.parse(execFileSync(process.execPath,args,{env,cwd:dir,timeout:65000,encoding:'utf8'}))
      console.log(JSON.stringify(result))
      assert.equal(result.state,'verified')
    }
  }finally{rmSync(dir,{recursive:true,force:true})}
}else{
  const done=Number(process.argv[2]),total=Number(process.argv[3]),locked=process.argv[4]
  assert.ok(Number.isSafeInteger(done)&&Number.isSafeInteger(total)&&done>0&&total>done&&['opening','closing'].includes(locked))
  const cwd=process.cwd(),prior=resume(cwd)
  const previous=prior.work?.revision??null
  const {data,expected,views}=sample(5,{done,total,locked})
  saveCheckpoint(cwd,'work',{previous,data})
  const input={full:resume(cwd).work.data,focused:pending(cwd).pending}
  const strategies=views.map(name=>({name,readOnly:true,tool:'local',async run(task,req){
    const view=name==='focused'?{next:task.focused.next,constraints:task.focused.constraints}:task.full
    const request=sample(7,{kind:'frames',model,input:JSON.stringify(view)})
    const response=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(29000),headers:{'content-type':'application/json'},
      body:JSON.stringify(request)})
    const packet=await response.json()
    assert.ok(response.ok&&packet.done&&packet.model===model)
    const obj=JSON.parse(packet.message.content)
    console.error(name,Number(obj.first),Number(obj.last),obj.protected===locked,obj.captionFirst===false)
    return {answer:obj,event:{...req,status:'completed'}}
  }}))
  const result=await adapt({input,scope:{project:prior.project,environment:'ollama',profile:model,evaluator:'pending-v1'},family:'frame-review',version:'1',strategies,
    budgetMs:60000,verify:(_,out)=>stableJSON(out)===stableJSON(expected)})
  console.log(JSON.stringify({model,state:result.state,attempts:result.trace.map(r=>[r.name,r.reason]),answer:result.answer,...result.adaptation}))
}
