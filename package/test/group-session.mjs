// Frank Sharpe · MIT · Real child processes with deterministic interruption points.
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {setTimeout as wait} from 'node:timers/promises'
import {snapshot,sessionOperation} from '../skills/fmp/scripts/dev-workspace.mjs'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const node=process.execPath
const names=['price','shipping']
export function groupSession(mode){return t=>{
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
 const policy={commands:[baseline,...readOnly],readOnly,parallel:2}
 const proc=spawn(node,[cli,'dev','session',JSON.stringify(policy)],opts)
 t.after(()=>{proc.stdin.end();proc.kill();fs.rmSync(base,{recursive:true,force:true})})
 const stdout=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
 const progress=[]
 createInterface({input:proc.stderr}).on('line',v=>{if(v.startsWith('{'))progress.push(JSON.parse(v))})
 async function send({args,input}){
  proc.stdin.write(JSON.stringify({args,input})+'\n')
  const row=await stdout.next()
  assert.ok(!row.done)
  return JSON.parse(row.value)
 }
 async function overlap(){
  for(let i=0;i<300;i++){
   if(names.every(k=>fs.existsSync(join(base,'started-'+k))))return
   await wait(10)
  }
  assert.fail('Both workers must start before release')
 }
 let pending,modeBits
 return {
   begin:()=>({node,baseline,readOnly}),
   send,
   started:()=>fs.existsSync(join(base,'started')),
   async launch(input){
    pending=send({args:['run','baseline','--',...baseline],input})
    for(let i=0;i<400&&!fs.existsSync(join(base,'started'));i++)await wait(10)
    return fs.existsSync(join(base,'started'))
   },
   scripts:paused=>{
    for(const k of names){
     const gate=paused?"const fs=require('node:fs');fs.writeFileSync('../started-"+k+"','');const until=Date.now()+8000;while(!fs.existsSync('../resume')){if(Date.now()>until)process.exit(2);Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5)};":""
     write(k+'-test.cjs',gate+"require('node:assert/strict').equal(require('./"+k+".cjs'),1,'"+k+" failure')")
    }
    return true
   },
   events:()=>progress,
   write:([id,value])=>{
    assert(names.includes(id)&&[1,2].includes(value))
    write(id+'.cjs','module.exports='+value)
    return true
   },
   async parallel(request){
    pending=send({args:['group','red'],input:request})
    await overlap()
    return progress
   },
   park:input=>JSON.parse(execFileSync(node,[cli,'dev','park'],{...opts,input:JSON.stringify(input)})),
   commit:message=>git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','--allow-empty','-qm',message??'new head'),
   journal:owner=>{
    const dir=join(base,'home','development-v1')
    const file=join(dir,fs.readdirSync(dir).find(n=>n.endsWith('.json')))
    const data=JSON.parse(fs.readFileSync(file))
    if(owner){data.approver=owner;fs.writeFileSync(file,JSON.stringify(data))}
    return {revision:data.revision,baseline:!!data.baseline,launcher:data.baseline?.launcher,approver:data.approver}
   },
   branch:create=>create?git('switch','-qc','new-branch'):git('switch','-q','work'),
   change:kind=>{
    const dest=join(cwd,stream?'keep-64':'price.cjs')
    if(kind==='restore'){
      fs.unlinkSync(dest);write('price.cjs','module.exports=1');fs.chmodSync(dest,modeBits)
      return true
    }
    modeBits=fs.statSync(dest).mode
    if(kind==='permission')fs.chmodSync(dest,0o755)
    else if(kind==='unexpected')write('unexpected.cjs','void 0')
    else if(kind==='symlink'){fs.unlinkSync(dest);fs.symlinkSync(stream?'keep-1':'shipping.cjs',dest)}
    else{
      assert.equal(kind,'replacement')
      const temp=stream?'new':'new.cjs'
      write(temp,stream?'p'.repeat(1024):'module.exports=2')
      fs.renameSync(join(cwd,temp),dest)
    }
    return true
   },
   retry:()=>{write('price.cjs','module.exports=1;');return true},
   fast:()=>sessionOperation(()=>snapshot(cwd),true),
   plain:()=>snapshot(cwd),
   files:op=>{
    if(op==='stream'){
     const old={...process.env}
     t.after(()=>{process.env=old})
     Object.assign(process.env,{FMP_FAST_GROUPS:'1',FMP_OVERLAP_CHECKS:'1',FMP_STREAM_CHECKS:'1'})
    }else if(op==='write'){write('keep-52','v'.repeat(1024));fs.chmodSync(join(cwd,'keep-0'),0o755)}
    else if(op==='rename')fs.renameSync(join(cwd,'keep-47'),join(cwd,'another'))
    else if(op==='large')write('another','x'.repeat(65537))
    else {assert.equal(op,'link');fs.symlinkSync('keep-1',join(cwd,'link'))}
    return true
   },
   resume:()=>{write('../resume','ok');return pending}
  }
 }
}
