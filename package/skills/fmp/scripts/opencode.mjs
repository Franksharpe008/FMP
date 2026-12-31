// First Motion Protocol · Frank Sharpe · MIT
// Use in a dedicated OpenCode process. No prompts or model outputs logged.
import {execFileSync} from 'node:child_process'
import {realpathSync} from 'node:fs'
import {isAbsolute} from 'node:path'
export default {id:'fmp-entry',async setup(ctx){
  const {FMP_NODE:node,FMP_CLI:cli,FMP_WORKSPACE:root,FMP_ALLOW_MODEL:allowed}=process.env
  if(![node,cli,root].every(v=>v&&isAbsolute(v))||!allowed)return
  const project=realpathSync(root)
  const active=new Map()
  await ctx.session.hook('prompt',async e=>{
    const text=typeof e.prompt.text==='string'?e.prompt.text:(e.prompt.parts??[]).filter(p=>p.type==='text').map(p=>p.text).join(' ')
    if(active.size>=64)active.delete(active.keys().next().value)
    active.set(e.sessionID,text.slice(0,16000))
  })
  await ctx.session.hook('context',async e=>{
    const model=[e.model?.providerID??e.model?.provider,e.model?.modelID??e.model?.id??e.model?.model].join('/')
    if(model!==allowed||!active.has(e.sessionID))return
    const cwd=ctx.location?.directory
    if(typeof cwd!=='string'||!isAbsolute(cwd)||realpathSync(cwd)!==project)return
    const part=e.system.find(x=>typeof x.text==='string')
    if(!part||e.system.some(x=>/FMP · First (?:Move|Motion) Protocol/.test(x.text)))return
    try{
      const ev={hook_event_name:'UserPromptSubmit',cwd,prompt:active.get(e.sessionID)}
      const row=JSON.parse(execFileSync(node,[cli,'hook'],{input:JSON.stringify(ev),encoding:'utf8',timeout:2400,cwd,env:{...process.env,FMP_PROFILE:model.replace('/' ,':')}}))
      const text=row.hookSpecificOutput?.additionalContext
      if(text)part.text+='\n'+text
    }catch{ /* Advisory only. Fail closed on unavailable context. */ }
  })
}}
