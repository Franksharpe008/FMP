// Frank Sharpe · MIT · Real child processes with deterministic interruption points.
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {setTimeout as wait} from 'node:timers/promises'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const node=process.execPath
const names=['price','shipping']
export async function open(t,mode,paused=false){
 const race=mode==='baseline',stream=mode==='stream'
 assert(['normal','prestart','fast','stream','baseline'].includes(mode))
 const base=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'fmp-overlap-')))
 const cwd=join(base,'repo')
 fs.mkdirSync(cwd)
 const write=(file,data)=>fs.writeFileSync(join(cwd,file),data)
 const opts={cwd,env:{PATH:process.env.PATH,HOME:base,FMP_HOME:join(base,'home'),FMP_DEV_PROGRESS:'1',
  FMP_FORCE_GIT_CLI:process.env.FMP_FORCE_GIT_CLI||'0',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},encoding:'utf8'}
 if(mode!=='normal')opts.env.FMP_PRESTART_NODE='1'
 if(stream||mode==='fast')opts.env.FMP_FAST_GROUPS='1'
 if(stream||mode==='fast'||race)opts.env.FMP_OVERLAP_CHECKS='1'
 if(stream)opts.env.FMP_STREAM_CHECKS='1'
 const git=(...args)=>execFileSync('git',args,opts)
 git('init','-qb','work')
 for(const name of names)write(name+'.cjs','module.exports=0')
 if(stream)for(let i=0;i<68;i++)write('keep-'+i,'z'.repeat(1024))
 if(race)write('base.cjs',`const fs=require('node:fs')
 fs.writeFileSync('../started','ok')
 const until=Date.now()+8000
 while(!fs.existsSync('../resume')){
  if(Date.now()>until)process.exit(2)
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5)
 }`)
 git('add','.')
 git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','-qm','fixture')
 const baseline=[node,race?'base.cjs':'--version']
 const readOnly=names.map(k=>[node,k+'-test.cjs'])
 const jobs=names.map((id,i)=>({id,argv:readOnly[i],signal:id+' failure'}))
 const policy={commands:[baseline,...readOnly],readOnly,parallel:2}
 const proc=spawn(node,[cli,'dev','session',JSON.stringify(policy)],opts)
 t.after(()=>{proc.stdin.end();proc.kill();fs.rmSync(base,{recursive:true,force:true})})
 const stdout=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
 const progress=[]
 createInterface({input:proc.stderr}).on('line',v=>{if(v.startsWith('{'))progress.push(JSON.parse(v))})
 async function send(args,input={}){
  proc.stdin.write(JSON.stringify({args,input})+'\n')
  const row=await stdout.next()
  assert.ok(!row.done)
  return JSON.parse(row.value)
 }
 let revision=0
 async function action(args,payload){
  const x=await send(args,{revision,...payload})
  assert.equal(x.state,'recorded',args.join(' '))
  assert.equal(x.result.revision,++revision)
  return x.result
 }
 await action(['design'],{team:true,scope:'project',goal:'Test two tasks',alternatives:['Repair','Replace'],choice:0,accept:['Keep zeros']})
 await action(['plan'],{tasks:names.map(id=>({id,outcome:'Fix rule',files:[id+'.cjs'],tests:[id+'-test.cjs'],check:'Uses approved value',resources:[id]}))})
 await action(['approve'],{by:'owner'})
 if(race){
  assert.equal(fs.existsSync(join(base,'started')),false)
  const running=send(['run','baseline','--',...baseline],{revision})
  for(let i=0;i<400&&!fs.existsSync(join(base,'started'));i++)await wait(10)
  assert.ok(fs.existsSync(join(base,'started')))
  return {running,send,revision,write,opts,git,base}
 }
 await action(['run','baseline','--',...baseline])
 await action(['dispatch'],{assignments:names.map(id=>({id,by:'owner-'+id}))})
 for(const k of names){
  const gate=paused?"const fs=require('node:fs');fs.writeFileSync('../started-"+k+"','');const until=Date.now()+8000;while(!fs.existsSync('../resume')){if(Date.now()>until)process.exit(2);Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5)};":""
  write(k+'-test.cjs',gate+"require('node:assert/strict').equal(require('./"+k+".cjs'),1,'"+k+" failure')")
 }
 async function overlap(){
  for(let i=0;i<300;i++){
   if(names.every(k=>fs.existsSync(join(base,'started-'+k))))return
   await wait(10)
  }
  assert.fail('Both workers must start before release')
 }
 return {opts,action,write,jobs,send,progress,overlap,revision,base,cwd,git}
}

export function groupSession(mode){
 return t=>{
  let task,pending,modeBits
  return {
   async begin(paused){
    task=await open(t,mode,paused)
    if(mode==='baseline')pending=task.running
    return {jobs:task.jobs??[],revision:task.revision,node}
   },
   send:({args,input})=>task.send(args,input),
   record:({args,input})=>task.action(args,input),
   events:()=>task.progress,
   write:([id,value])=>{
    assert(names.includes(id)&&[1,2].includes(value))
    task.write(id+'.cjs','module.exports='+value)
    return true
   },
   async parallel(request){
    pending=task.send(['group','red'],request)
    await task.overlap()
    return task.progress
   },
   park:input=>JSON.parse(execFileSync(node,[cli,'dev','park'],{...task.opts,input:JSON.stringify(input)})),
   commit:message=>task.git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','--allow-empty','-qm',message??'new head'),
   journal:owner=>{
    const dir=join(task.base,'home','development-v1')
    const file=join(dir,fs.readdirSync(dir).find(n=>n.endsWith('.json')))
    const data=JSON.parse(fs.readFileSync(file))
    if(owner){data.approver=owner;fs.writeFileSync(file,JSON.stringify(data))}
    return {revision:data.revision,baseline:!!data.baseline,launcher:data.baseline?.launcher,approver:data.approver}
   },
   branch:create=>create?task.git('switch','-qc','new-branch'):task.git('switch','-q','work'),
   change:kind=>{
    const stream=mode==='stream',dest=join(task.cwd,stream?'keep-64':'price.cjs')
    if(kind==='restore'){
      fs.unlinkSync(dest);task.write('price.cjs','module.exports=1');fs.chmodSync(dest,modeBits)
      return true
    }
    modeBits=fs.statSync(dest).mode
    if(kind==='permission')fs.chmodSync(dest,0o755)
    else if(kind==='unexpected')task.write('unexpected.cjs','void 0')
    else if(kind==='symlink'){fs.unlinkSync(dest);fs.symlinkSync(stream?'keep-1':'shipping.cjs',dest)}
    else{
      assert.equal(kind,'replacement')
      const temp=stream?'new':'new.cjs'
      task.write(temp,stream?'p'.repeat(1024):'module.exports=2')
      fs.renameSync(join(task.cwd,temp),dest)
    }
    return true
   },
   resume:()=>{task.write('../resume','ok');return pending}
  }
 }
}
