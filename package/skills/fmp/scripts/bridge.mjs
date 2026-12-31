// FMP · Frank Sharpe · MIT. Local stdio, closed list of read-only operations.
import {once} from 'node:events'
import {strictRecord} from './strict-record.mjs'
import {search} from './entry.mjs'
import {recommend,withSkills} from './task-entry.mjs'
import {restartFlags} from './engine.mjs'
const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
const annotations={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
const tool=(name,description,properties,required=Object.keys(properties))=>({name,description,annotations,
  inputSchema:{type:'object',properties,required,additionalProperties:false}})
const tools=[
  tool('fmp_find','Browse FMP commands and guide locations by keyword. Omit the keyword for the complete directory.',{query:{type:'string',maxLength:256}},[]),
  tool('fmp_suggest','Use at task entry with a short sanitized brief. Returns guidance, including three creative directions on matching requests. Takes no action and grants no permission.',{task:{type:'string',minLength:1,maxLength:8192},skills:{type:'array',description:'Optional short capability labels of approved available skills. Match indices start at zero.',maxItems:256,items:{type:'string',minLength:1,maxLength:200}}},['task']),
  tool('fmp_check_runs','Check paired job IDs and versions with Blood. Each row is requested ID, requested version, returned ID, returned version. True means stale.',{rows:{type:'array',minItems:1,maxItems:256,items:{type:'array',minItems:4,maxItems:4,items:{type:'string',minLength:1,maxLength:512}}}})
]
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const ok=v=>{if(!v)throw Error('Invalid arguments')}
function evaluate(name,args){
  const spec=tools.find(t=>t.name===name)
  ok(spec&&object(args)&&Object.keys(args).every(k=>Object.hasOwn(spec.inputSchema.properties,k)))
  if(name==='fmp_find'){
    ok(args.query===undefined||typeof args.query==='string'&&args.query.length<=256)
    return search(args.query)
  }
  if(name==='fmp_suggest'){
    ok(typeof args.task==='string'&&args.task.trim()&&args.task.length<=8192)
    return Object.hasOwn(args,'skills')?withSkills(args.task,args.skills):recommend(args.task)
  }
  const rows=args.rows
  ok(Array.isArray(rows)&&rows.length<=256)
  const stale=restartFlags(rows)
  ok(stale.every((flag,i)=>flag===(rows[i][0]!==rows[i][2]||rows[i][1]!==rows[i][3])))
  return {stale}
}
export async function bridge(version){
  let ready=false,negotiated=false
  const send=async packet=>{
    if(!process.stdout.write(JSON.stringify({jsonrpc:'2.0',...packet})+'\n'))await once(process.stdout,'drain')
  }
  async function onLine(raw){
    let msg
    try{msg=strictRecord(new TextDecoder('utf8',{fatal:true}).decode(raw))}
    catch{return send({id:null,error:{code:-32700,message:'Invalid JSON line or duplicate fields'}})}
    const id=msg?.id
    if(!object(msg)||msg.jsonrpc!=='2.0'||typeof msg.method!=='string'||(id!==undefined&&typeof id!=='string'&&!Number.isSafeInteger(id)))return send({id:null,error:{code:-32600,message:'Invalid request'}})
    const {method,params={}}=msg
    if(id===undefined){
      if(method==='notifications/initialized'&&negotiated)ready=true
      return
    }
    const result=data=>send({id,result:data}),error=(code,message)=>send({id,error:{code,message}})
    if(!object(params))return error(-32602,'Expected parameters object')
    if(method==='ping')return result({})
    if(method==='initialize'){
      if(typeof params.protocolVersion!=='string'||negotiated)return error(-32602,'Start a new connection with a protocol version')
      negotiated=true
      return result({protocolVersion:versions.includes(params.protocolVersion)?params.protocolVersion:versions[0],
        capabilities:{tools:{listChanged:false}},serverInfo:{name:'fmp',version}})
    }
    if(!ready)return error(-32002,'Initialize the client first')
    if(method==='tools/list')return result({tools})
    if(method!=='tools/call')return error(-32601,'Unknown method')
    if(!tools.some(t=>t.name===params.name))return error(-32602,'Unknown tool. Use tools/list.')
    let response
    try{response={content:[{type:'text',text:JSON.stringify(evaluate(params.name,params.arguments===undefined?{}:params.arguments))}]}}
    catch{response={isError:true,content:[{type:'text',text:'Invalid input. Check the fields and size limits in tools/list.'}]}}
    return result(response)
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
