// FMP · Frank Sharpe · MIT. Local stdio, closed list of read-only operations.
import {strictRecord,readLines,sendLine} from './strict-record.mjs'
import {search} from './entry.mjs'
import {recommend,withSkills} from './task-entry.mjs'
import {restartFlags} from './engine.mjs'
import {advise} from './advisor.mjs'
export function checkedRuns(rows,message){
  const stale=restartFlags(rows)
  if(!stale.every((v,i)=>v===(rows[i][0]!==rows[i][2]||rows[i][1]!==rows[i][3])))throw Error(message)
  return {stale}
}
function evaluate(call,args){
  if(call==='find')return search(args?.query)
  if(call==='suggest')return recommend(args.task)
  if(call==='skills')return withSkills(args.task,args.skills)
  if(call!=='runs')throw Error('Invalid arguments')
  return checkedRuns(args.rows,'Invalid arguments')
}
export async function bridge(version){
  let phase=0
  const send=value=>sendLine(JSON.stringify(value))
  const fail=reason=>send(advise(586,reason))
  return readLines(true,async raw=>{
    if(!raw)return fail('oversize')
    let message,turn
    try{message=strictRecord(new TextDecoder('utf8',{fatal:true}).decode(raw))}
    catch{return fail('malformed')}
    try{turn=advise(584,JSON.stringify({phase,version,message}),32768)}
    catch{return fail('invalid')}
    phase=turn.phase
    const {reply,call}=turn
    if(!reply)return
    if(turn.echo)reply.id=message.id
    if(call){
      let text=''
      try{text=JSON.stringify(evaluate(call,message.params?.arguments))}catch{}
      reply.result=advise(585,text,Buffer.byteLength(text)*2+512)
    }
    return send(reply)
  })
}
