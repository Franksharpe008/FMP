// First Motion Protocol · Frank Sharpe · MIT
import {isolated,cli} from './contracts.mjs'
import {mkdirSync,chmodSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFile} from 'node:child_process'
isolated(73,({call,cwd,env,home},id,t)=>{
 const io={run:([cmd,input=null,over])=>call(cmd,input,over)}
 if(id===0)return {...io,submit:items=>Promise.all(items.map(body=>new Promise(resolve=>{
  const p=execFile(process.execPath,[cli,'checkpoint'],{cwd,env},(e,out,err)=>resolve({ok:!e,err}))
  p.stdin.end(JSON.stringify(body))
 })))}
 if(id===1){
  let f
  return {...io,
   private(){mkdirSync(home);if(!process.getuid)return false;chmodSync(home,0o755);return true},
   restore(){chmodSync(home,0o700);return true},
   damage(){
    const root=join(home,'continuity-v1'),dir=join(root,readdirSync(root)[0])
    f=join(dir,readdirSync(dir)[0])
    writeFileSync(f,'{');return true
   },
   stored:()=>readFileSync(f,'utf8')
  }
 }
 const saved=process.env,hooks={},location={directory:cwd}
 const event={sessionID:'test',system:[{text:'Base'}],model:{id:'test',providerID:'ollama'}}
 t.after(()=>{process.env=saved})
 return {...io,
  async setup(){
   const plugin=(await import('../skills/fmp/scripts/opencode.mjs')).default
   process.env={...env,FMP_NODE:process.execPath,FMP_CLI:cli,FMP_WORKSPACE:cwd,FMP_ALLOW_MODEL:'ollama/test',FMP_ATTACH_HANDOFF:'pending'}
   await plugin.setup({location,session:{hook:(k,v)=>{hooks[k]=v}}})
   return true
  },
  async context([model,root]){
   location.directory=root?cwd:tmpdir()
   await hooks.context(model?event:{...event,model:{...event.model,id:'else'}})
   return event.system[0].text
  },
  async prompt(){await hooks.prompt({sessionID:'test',prompt:{parts:[{type:'text',text:'Resume'}]}});return true}
 }
})

isolated(22,({call,cwd},id)=>{
 if(id===4){
  return {adapt:async opts=>{
   const {adapt}=await import('../skills/fmp/scripts/adaptive.mjs')
   for(const s of opts.strategies)s.run=(i,event)=>({event:{...event,status:'completed'},answer:s.name})
   return adapt({...opts,verify:(i,r)=>i===r})
  }}
 }
 const app=join(cwd,'app')
 return {
  run:([cmd,input=null,over,,sub])=>call(cmd,input,over,sub?app:cwd),
  mkdir:()=>mkdirSync(app)??null,cwd:()=>cwd,tmp:tmpdir,iso:n=>new Date(n).toISOString()
 }
})
