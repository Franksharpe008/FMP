// FMP · Frank Sharpe · MIT. Native Antigravity PreInvocation, no tool decisions.
import {strictRecord} from './strict-record.mjs'
let result={}
try{
  const blocks=[]
  let size=0
  for await(const b of process.stdin){
    size+=b.length
    if(size>1048576)throw Error('Input exceeds limit')
    blocks.push(b)
  }
  const event=strictRecord(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(blocks)))
  if(event?.hookEventName==='PreInvocation'&&event.invocationNum===0&&typeof event.lastUserInput==='string'){
    const {entry}=await import('./task-entry.mjs')
    const cue=entry(event.lastUserInput)
    if(cue)result={injectSteps:[{systemMessage:{systemMessage:cue}}]}
  }
}catch{}
process.stdout.write(JSON.stringify(result)+'\n')
