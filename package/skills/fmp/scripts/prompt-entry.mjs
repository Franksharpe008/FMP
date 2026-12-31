// FMP · Frank Sharpe · MIT. Prompt-only hooks for Codex and Claude Code.
// Never read a workspace, change a permission, launch an agent or persist an event here.
import {strictRecord} from './strict-record.mjs'
let result={}
try{
  let size=0
  const parts=[]
  for await(const part of process.stdin){
    size+=part.length
    if(size>1048576)throw Error('Oversized event')
    parts.push(part)
  }
  const event=strictRecord(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(parts)))
  if(event?.hook_event_name==='UserPromptSubmit'&&typeof event.prompt==='string'){
    const {entry}=await import('./task-entry.mjs')
    const additionalContext=entry(event.prompt)
    if(additionalContext)result={hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext}}
  }
}catch{}
process.stdout.write(JSON.stringify(result)+'\n')
