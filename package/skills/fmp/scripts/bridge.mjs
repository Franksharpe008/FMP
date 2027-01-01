// FMP · Frank Sharpe · MIT. Local stdio, closed list of read-only operations.
import {once} from 'node:events'
import {strictRecord} from './strict-record.mjs'
import {search} from './entry.mjs'
import {recommend,withSkills} from './task-entry.mjs'
import {restartFlags} from './engine.mjs'
import {advise} from './advisor.mjs'
function evaluate(call,args){
  if(call==='find')return search(args?.query)
  if(call==='suggest')return recommend(args.task)
  if(call==='skills')return withSkills(args.task,args.skills)
  if(call!=='runs')throw Error('Invalid arguments')
  const {rows}=args,stale=restartFlags(rows)
  if(!stale.every((flag,i)=>flag===(rows[i][0]!==rows[i][2]||rows[i][1]!==rows[i][3])))throw Error('Invalid arguments')
  return {stale}
}
export async function bridge(version){
  let phase=0
  const send=async packet=>{
    if(!process.stdout.write(JSON.stringify({jsonrpc:'2.0',...packet})+'\n'))await once(process.stdout,'drain')
  }
  async function onLine(raw){
    let msg
    try{msg=strictRecord(new TextDecoder('utf8',{fatal:true}).decode(raw))}
    catch{return send({id:null,error:{code:-32700,message:'Invalid JSON line or duplicate fields'}})}
    let step
    try{step=advise(94,JSON.stringify({phase,version,message:msg}),32768)}
    catch{return send({id:null,error:{code:-32600,message:'Invalid request'}})}
    phase=step.phase
    if(step.call==='silent')return
    const id=step.error?.code===-32600?null:msg.id
    if(step.error)return send({id,error:step.error})
    if(!step.call)return send({id,result:step.result})
    try{
      const value=evaluate(step.call,msg.params?.arguments)
      return send({id,result:{content:[{type:'text',text:JSON.stringify(value)}]}})
    }catch{
      return send({id,result:{isError:true,content:[{type:'text',text:'Invalid input. Check the fields and size limits in tools/list.'}]}})
    }
  }
  let parts=[],n=0
  for await (const chunk of process.stdin){
    let start=0
    while(start<chunk.length){
      const end=chunk.indexOf(10,start)
      const part=chunk.subarray(start,end<0?chunk.length:end)
      n+=part.length
      if(n<=2**20)parts.push(part)
      if(end===-1)break
      if(n>2**20)await send({id:null,error:{code:-32600,message:'Line exceeds one MiB'}})
      else if(n)await onLine(Buffer.concat(parts,n))
      parts=[];n=0;start=end+1
    }
  }
  if(n&&n<=2**20)await onLine(Buffer.concat(parts,n))
}
