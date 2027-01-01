// First Motion Protocol · Frank Sharpe · MIT
// Reorder an explicit set of trusted read-only methods. No saved prompts or code.
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {digest,stableJSON} from './engine.mjs'
import {memoryPolicy as decide} from './memory-port.mjs'
import {advise} from './advisor.mjs'
import {resolveTask,scopeLabels} from './agent.mjs'
import {memoryDirectory,readPrivate} from './continuity.mjs'

export async function adapt(options){
  const {scope,strategies,family,version}=options
  const started=performance.now()
  if(!decide(150,{mode:'adapt',labels:scopeLabels(scope,family,version)})||
    !Array.isArray(strategies)||!strategies.every(s=>s.readOnly===true))
    throw Error('Supply a versioned task family, a full scope and read-only strategies')
  const key=digest(stableJSON([family,version,scope,strategies.map(s=>[s.name,s.tool])]))
  const file=path.join(memoryDirectory(),'route-'+key+'.json')
  const prior=readPrivate(file)
  const snapshot={prior:prior||null,key,count:strategies.length,now:Date.now()}
  const ordered=decide(151,snapshot).map(i=>strategies[i])
  const result=await resolveTask({...options,strategies:ordered})
  const finish=action=>({...result,adaptation:{action,first:ordered[0].name,elapsedMs:performance.now()-started}})
  const {action,index:winner,write}=decide(73,{...snapshot,state:result.state,
    names:strategies.map(s=>s.name),last:result.trace.at(-1)?.name})
  if(!write)return finish(action)
  const lock=file+'.lock',tmp=path.join(lock,'new')
  try{fs.mkdirSync(lock,{mode:0o700})}catch(e){if(e.code==='EEXIST')return finish('busy');throw e}
  try{
    if(readPrivate(file)?.revision!==prior?.revision)return finish('newer result kept')
    const row={key,index:winner,revision:randomUUID(),at:Date.now()}
    fs.writeFileSync(tmp,JSON.stringify(row),{flag:'wx',mode:0o600})
    fs.renameSync(tmp,file)
    return finish(action)
  }finally{fs.rmSync(tmp,{force:true});fs.rmdirSync(lock)}
}

// Keep the verifier independent of both candidate methods.
export async function files(input,project,practice=false){
  const sizes=Array.isArray(input)&&input.length<=20000
    ?Array.from(input,n=>typeof n==='string'&&!/[\r\n]/.test(n)?n.length:0):null
  const plan=decide(152,{sizes,node:process.versions.node.split('.')[0]})
  plan.scope.project=project
  for(const method of plan.strategies)method.run=(list,event)=>{
    const ids=advise(153,JSON.stringify({method:method.name,endings:list.map(n=>n.slice(-4))}),131072)
    return {answer:ids.map(i=>list[i]),event:{...event,status:'completed'}}
  }
  const result=await adapt({...plan,input,
    verify:(list,value)=>stableJSON(list.filter(n=>/\.csv$/i.test(n)))===stableJSON(value)})
  if(result.state!=='verified')throw Error('No verified answer')
  return {matches:practice?result.answer.length:result.answer,attempts:result.trace.map(x=>x.name),...result.adaptation}
}
