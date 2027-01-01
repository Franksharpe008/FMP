// Frank Sharpe · MIT · local Ollama only. Synthetic inputs, isolated state.
import {session,child} from '../session.mjs'
import assert from 'node:assert/strict'
import {adapt} from '../../skills/fmp/scripts/adaptive.mjs'
import {resume,pending,saveCheckpoint} from '../../skills/fmp/scripts/continuity.mjs'
import {stableJSON} from '../../skills/fmp/scripts/engine.mjs'
import {packet} from '../local.mjs'
import {sample,plan} from '../field/cases.mjs'
const [model]=plan.models
if(!process.argv[2]){
  await session('fmp-session-',dir=>{
    const env={FMP_PERSON:'test',FMP_PROJECT:'clip',FMP_HOST:'local',FMP_MODEL:model}
    for(const {done,total,locked} of sample(5,null)){
      const result=JSON.parse(child(dir,import.meta.url,[done,total,locked],65000,env))
      console.log(JSON.stringify(result))
      assert.equal(result.state,'verified')
    }
  })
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
    const reply=await packet(request,29000)
    const obj=JSON.parse(reply.message.content)
    console.error(name,Number(obj.first),Number(obj.last),obj.protected===locked,obj.captionFirst===false)
    return {answer:obj,event:{...req,status:'completed'}}
  }}))
  const result=await adapt({input,scope:{project:prior.project,environment:'ollama',profile:model,evaluator:'pending-v1'},family:'frame-review',version:'1',strategies,
    budgetMs:60000,verify:(_,out)=>stableJSON(out)===stableJSON(expected)})
  console.log(JSON.stringify({model,state:result.state,attempts:result.trace.map(r=>[r.name,r.reason]),answer:result.answer,...result.adaptation}))
}
