// FMP · Frank Sharpe · MIT. Local stdio, closed list of read-only operations.
import {strictRecord,readLines,sendLine} from './strict-record.mjs'
import {taskWords} from './task-entry.mjs'
import {restartFlags} from './engine.mjs'
import {advise} from './advisor.mjs'
export function checkedRuns(rows,message){
  const stale=restartFlags(rows)
  if(!stale.every((v,i)=>v===(rows[i][0]!==rows[i][2]||rows[i][1]!==rows[i][3])))throw Error(message)
  return {stale}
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
    const args=message?.params?.arguments
    const words=typeof args?.task==='string'&&args.task.length<=8192?taskWords(args.task):undefined
    const query=typeof args?.query==='string'&&args.query.length<=256?args.query.trim().toLowerCase().replace(/^fmp\s+/,''):undefined
    try{turn=advise(852,JSON.stringify({request:{phase,version,message},words,query}),524288)}
    catch{return fail('invalid')}
    phase=turn.phase
    const {reply,call}=turn
    if(!reply)return
    if(turn.echo)reply.id=message.id
    if(call==='runs'&&!reply.result.isError){
      try{
        if(reply.result.content[0].text!==JSON.stringify(checkedRuns(args.rows,'Invalid arguments')))throw Error()
      }catch{reply.result=advise(585,'')}
    }
    return send(reply)
  })
}
