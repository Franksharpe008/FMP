// Synthetic examples share one loopback transport. A failed or incomplete
// request never becomes a model answer. The caller grades the content.
import {createHash} from 'node:crypto'
export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
function endpoint(port=11434){
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local test port')
 return 'http://127.0.0.1:'+port+'/api'
}
export async function models(timeout,port){
 return (await (await fetch(endpoint(port)+'/tags',{redirect:'error',signal:AbortSignal.timeout(timeout)})).json()).models
}
export function chat(request,timeout,port){
 return fetch(endpoint(port)+'/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(timeout),
   headers:{'content-type':'application/json'},body:JSON.stringify(request)})
}
export async function packet(request,timeout,port){
 const response=await chat(request,timeout,port)
 const result=await response.json()
 if(!response.ok||!result.done||result.model!==request.model)throw Error('Incomplete local comparison')
 return result
}

// Length-limited replies and missing lists never count as empty answers.
export function answerList(reply,key='findings'){
 if(reply.done_reason==='length')throw Error()
 const list=JSON.parse(reply.message.content)[key]
 if(!Array.isArray(list))throw Error()
 return list
}
