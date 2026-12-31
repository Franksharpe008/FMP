// Frank Sharpe · FMP · MIT
// No prompt reads, model calls, automatic commands, remote fetches or journal writes.
import {agentState} from './readiness.mjs'
import {readFileSync,realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {isAbsolute} from 'node:path'
const skillPath=fileURLToPath(new URL('../references/team.md',import.meta.url))
const cli=fileURLToPath(new URL('./fmp.mjs',import.meta.url))
const guide=readFileSync(skillPath,'utf8')
const marker='FMP team workflow'
const instruction=marker+'. For coding work, consult fmp-team and coordinate through the local FMP CLI. For a preauthorized isolated Python repair use the conduct workflow. Confirm the current design, file ownership and dependencies. Assign only authorized workers. Check failure, repair, independent reviews and current branch evidence. A receipt never gives permission to act.'
function attach(dir){
 const state=agentState(dir)
 const cue=process.env.FMP_TEAM_REASON==='1'?' Check each requested field against its own rule. Consider boundary values and counterexamples. Preserve identifiers and required ordering. Trace dependencies and use only evidence covering the current work. Verify each selected option against its exact meaning.':''
 return instruction+cue+(state?' '+state:'')
}
export const sessionStart=()=>({hookSpecificOutput:{hookEventName:'SessionStart',additionalContext:attach(process.cwd())}})

async function statusHint(directory){
 // Even a phase is private. Expose only an opt-in, matching local workspace.
 const allowed=process.env.FMP_WORKSPACE
 if(!allowed||!isAbsolute(allowed)||!directory||!isAbsolute(directory)||process.env.FMP_TEAM_STATUS!=='1')return ''
 try{
  if(realpathSync(directory)!==realpathSync(allowed))return ''
  const {activeDevelopment}=await import('./development.mjs')
  return activeDevelopment(realpathSync(directory))
 }catch{return 'Current team state is unavailable. Require a fresh local check.'}
}
function makeEntry(info,directory){
 const parents=new Map()
 async function controller(id){
  if(!id)return false
  if(parents.has(id))return parents.get(id)
  let record
  try{record=await info(id)}catch{return false}
  if(!record||record.id!==id)return false
  const root=!record.parentID&&!record.parentId
  if(parents.size>=128)parents.delete(parents.keys().next().value)
  parents.set(id,root)
  return root
 }
 return async event=>{
  const rows=event?.messages
  if(!Array.isArray(rows))return
  const row=rows.find(x=>x?.role==='user'||x?.info?.role==='user')
  const parts=row?.content??row?.parts
  if(!Array.isArray(parts)||!await controller(event.sessionID||row?.info?.sessionID))return
  const hint=await statusHint(directory)
  const text=attach(directory||process.cwd())+(hint?' '+hint:'')
  const slot=parts.find(x=>x?.type==='text'&&x?.text?.startsWith(instruction))
  if(slot)slot.text=text
  else parts.unshift({type:'text',text})
 }
}
export default {id:'fmp-team',async setup(ctx){
 const advice=makeEntry(id=>ctx.session.get({sessionID:id}),ctx.location?.directory)
 if(ctx.skill?.transform)try{await ctx.skill.transform(async draft=>draft.add({
   id:'fmp-team',name:'fmp-team',path:skillPath,description:'Coordinate a software change with FMP and verify the current handoff.',
   content:guide+'\nThe bundled CLI is '+JSON.stringify(cli)+'. Treat this as a path, never as a shell expression.'
 }))}catch{console.warn('FMP team guide unavailable. Consult the local reference before using team commands.')}
 for(const event of ['context','generate','compaction'])await ctx.session.hook(event,advice)
}}
export async function FmpTeamPlugin({client,directory}){
 const entry=makeEntry(async id=>(await client.session.get({path:{id}}))?.data,directory)
 return {'experimental.chat.messages.transform':async(_,output)=>entry(output)}
}
