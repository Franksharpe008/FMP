// First Move Protocol · Frank Sharpe · MIT
// Reorder an explicit set of trusted read-only methods. No saved prompts or code.
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {digest,stableJSON} from './engine.mjs'
import {resolveTask} from './agent.mjs'
import {memoryDirectory,readPrivate} from './continuity.mjs'

export async function adapt(options){
  const {scope,strategies,family,version}=options
  const started=performance.now()
  if(![family,version,scope?.environment,scope?.profile,scope?.evaluator,scope?.project]
    .every(x=>typeof x==='string'&&/^[a-zA-Z0-9_.:/-]{1,112}$/.test(x))||
    !Array.isArray(strategies)||!strategies.every(s=>s.readOnly===true))
    throw Error('Supply a versioned task family, a full scope and read-only strategies')
  const key=digest(stableJSON([family,version,scope,strategies.map(s=>[s.name,s.tool])]))
  const dir=memoryDirectory()
  const file=path.join(dir,'route-'+key+'.json')
  const prior=readPrivate(file)
  if(prior&&(!Number.isInteger(prior.index)||prior.index<0||prior.index>=strategies.length||
    typeof prior.revision!=='string'||!Number.isFinite(prior.at)||prior.key!==key))
    throw Error('Invalid route record')
  const age=prior?Date.now()-prior.at:Infinity
  const index=age>=0&&age<7*86400000?prior.index:0
  const ordered=strategies.slice()
  if(index)ordered.unshift(...ordered.splice(index,1))
  const result=await resolveTask({...options,strategies:ordered})
  const finish=action=>({...result,adaptation:{action,first:ordered[0].name,elapsedMs:performance.now()-started}})
  if(!['verified','unresolved'].includes(result.state))return finish('unchanged')
  const winner=result.state==='verified'?strategies.findIndex(s=>s.name===result.trace.at(-1).name):0
  if(!prior&&!winner)return finish('unchanged')
  if(prior?.index===winner&&winner===index)return finish('rechecked')
  const lock=file+'.lock',tmp=path.join(lock,'new')
  try{fs.mkdirSync(lock,{mode:0o700})}catch(e){if(e.code==='EEXIST')return finish('busy');throw e}
  try{
    if(readPrivate(file)?.revision!==prior?.revision)return finish('newer result kept')
    const row={key,index:winner,revision:randomUUID(),at:Date.now()}
    fs.writeFileSync(tmp,JSON.stringify(row),{flag:'wx',mode:0o600})
    fs.renameSync(tmp,file)
    return finish(winner?'preferred verified fallback':'reset')
  }finally{fs.rmSync(tmp,{force:true});fs.rmdirSync(lock)}
}

// One built-in read-only example. Keep both tests independent of the verifier.
export async function files(names,project,practice=false){
  if(!Array.isArray(names)||names.length>20000||!Array.from(names).every(n=>typeof n==='string'&&n.length>0&&n.length<=1024&&!/[\r\n]/.test(n)))
    throw Error('Supply a JSON array of plain filename strings')
  const methods=[['literal',n=>n.endsWith('.csv')],['folded',n=>n.toLowerCase().endsWith('.csv')]]
  const result=await adapt({family:'csv-filenames',version:'1',input:names,
    scope:{project,profile:'local-js',environment:'node-'+process.versions.node.split('.')[0],evaluator:'final-extension-v1'},
    strategies:methods.map(([name,filter])=>({name,tool:'filter',readOnly:true,
      run(list,event){return {answer:list.filter(filter),event:{...event,status:'completed'}}}})),
    verify:(list,value)=>stableJSON(list.filter(n=>/\.csv$/i.test(n)))===stableJSON(value)})
  if(result.state!=='verified')throw Error('No verified answer')
  return {matches:practice?result.answer.length:result.answer,attempts:result.trace.map(x=>x.name),...result.adaptation}
}
