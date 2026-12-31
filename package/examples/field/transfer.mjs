// Local Ollama opt-in trial. Each request is synthetic. There is no host setup.
import {casesFor,request,plan} from './cases.mjs'
import {stableJSON} from '../../skills/fmp/scripts/engine.mjs'
import {reconcileWithAgent,reconcile} from '../../skills/fmp/scripts/reconcile.mjs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const schema={type:'object',properties:{findings:{type:'array',items:{type:'string'}}},required:['findings'],additionalProperties:false}
const base='http://127.0.0.1:11434/api'
const hash=obj=>createHash('sha256').update(JSON.stringify(obj)).digest('hex')
const same=(answer,labels)=>Array.isArray(answer)&&JSON.stringify(answer.slice().sort())===JSON.stringify(labels.slice().sort())
const tasks=[['shipping',25],['sound',26],['publishing',28],['sound',31],['shipping',34],['publishing',37],['shipping',39],['sound',43]]
async function evaluate(which,idx,rep,mode){
  const model=plan.models[which]
  const [kind,n]=tasks[idx]
  const {batch,issues}=casesFor(kind,n,730191+rep*935)
  let calls=0,raw=null,transport=false,malformed=false
  const ask=async input=>{
    calls++
    try{
      const content=request+'\n'+stableJSON(input)
      const resp=await fetch(base+'/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
        headers:{'content-type':'application/json'},body:JSON.stringify({model,messages:[{role:'user',content}],
        format:schema,stream:false,think:false,options:{temperature:0,num_ctx:4096,num_predict:180,seed:17},keep_alive:'3m'})})
      const json=await resp.json()
      if(!resp.ok||!json.done||json.model!==model)throw Error('Local request incomplete')
      try{
        if(json.done_reason==='length')throw Error()
        const list=JSON.parse(json.message.content).findings
        if(!Array.isArray(list)||list.some(x=>typeof x!=='string'||x.split('|').length!==2))throw Error()
        raw=list.map(x=>x.split('|'))
      }catch{malformed=true;raw=null}
      return raw
    }catch{transport=true;throw Error('Local request failed')}
  }
  const start=performance.now()
  let result
  if(mode==='model')result={first:'agent',findings:await ask(batch)}
  else if(mode==='local')result={first:'index',...reconcile(batch)}
  else result=await reconcileWithAgent(batch,{ask,project:'new-work',environment:'ollama',profile:model})
  const internalMs=performance.now()-start
  // A connection error must never receive credit for apparent improvement.
  if(transport)throw Error('Model unavailable')
  return {first:result.first,attempts:result.attempts,calls,malformed,rawCorrect:!calls?null:same(raw,issues),
    correct:same(result.findings,issues),answer:hash(result.findings?.slice().sort()??null),internalMs}
}
if(process.argv[2]==='child'){
  const [which,idx,rep]=process.argv.slice(3,6).map(Number)
  const mode=process.argv[6]
  assert.ok([0,1].includes(which)&&tasks[idx]&&[0,1].includes(rep)&&['model','local','adaptive'].includes(mode))
  console.log(JSON.stringify(await evaluate(which,idx,rep,mode)))
}else{
  if(process.argv[2]!=='--local-models')throw Error('Run with --local-models to test the two installed local models')
  const installed=(await (await fetch(base+'/tags',{redirect:'error',signal:AbortSignal.timeout(3000)})).json()).models
  for(const model of plan.models)assert.ok(installed.some(m=>m.name===model))
  for(const rep of [0,1]){
    const home=mkdtempSync(join(tmpdir(),'fmp-compare-'))
    try{
      for(const [which,model] of plan.models.entries()){
        const modelDigest=installed.find(m=>m.name===model).digest
        for(const [idx,[kind,n]] of tasks.entries()){
          const order=(idx+rep+which)%2?['model','local','adaptive']:['adaptive','local','model']
          const row={rep,idx,profile:model,modelDigest,kind,n,order}
          for(const mode of order){
            const begin=performance.now()
            const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'child',which,idx,rep,mode],
              {env:{...process.env,FMP_HOME:home,FMP_PERSON:'field'},encoding:'utf8',timeout:35000})
            const totalMs=performance.now()-begin
            if(child.status!==0)throw Error('Incomplete local comparison. '+child.stderr.slice(-240))
            row[mode]={...JSON.parse(child.stdout),totalMs}
          }
          assert.ok(row.adaptive.correct&&row.local.correct)
          console.log(JSON.stringify(row))
        }
      }
    }finally{rmSync(home,{recursive:true,force:true})}
  }
}
