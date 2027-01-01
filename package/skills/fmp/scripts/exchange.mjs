// Frank Sharpe · First Motion Protocol · MIT
// One read-only task. The receiving host supplies its own current request.
// The digest binds data to a revision. It is neither permission nor authentication.
import {isDeepStrictEqual} from 'node:util'
import {memoryPolicy,need,exact,dict} from './memory-port.mjs'
import {cycle} from './cycle.mjs'
import {handoffGate,digest,stableJSON} from './engine.mjs'
const gate=(r,current)=>handoffGate(current,r.state==='checked',Boolean(r.result?.inspiration||r.result?.originality))
const tag=x=>typeof x==='string'&&x.length<=96&&x.isWellFormed()?x:''
const cap=2097152
export function exchange(request){
 need(exact(request,['protocol','id','revision','task']),'Supply protocol, id, revision and task')
 const {protocol,id,revision,task}=request
 memoryPolicy(484,{protocol:tag(protocol),id:tag(id),revision:tag(revision),
  readOnly:dict(task)&&!Object.hasOwn(task,'previous')})
 const batchOnly=exact(task,['goal','batch'])
 const key=batchOnly?null:stableJSON(request)
 if(!batchOnly)need(Buffer.byteLength(key)<=cap&&isDeepStrictEqual(JSON.parse(key),request),'Expected up to 2 MiB of finite JSON data')
 const report=JSON.parse(JSON.stringify(cycle(task,process.cwd())))
 const canonical=key??stableJSON(request)
 const action=gate(report,true)
 need(action!=='reject','Incomplete evidence')
 const receipt={protocol,id,revision,requestDigest:digest(canonical),action,report}
 need(Buffer.byteLength(canonical)+Buffer.byteLength(JSON.stringify(receipt))+24<=cap,'Split work into smaller requests to enable verification')
 return receipt
}
export function verify(input){
 need(exact(input,['request','receipt']),'Supply the current request and received receipt')
 const expected=exchange(input.request)
 need(gate(expected.report,isDeepStrictEqual(expected,input.receipt))===expected.action,'Receipt differs from the current task. Recheck the source.')
 const {protocol,id,revision,action}=expected
 return {protocol,id,revision,action,matched:true}
}

// Resolve labels from the receiving host only. Labels are data, never commands.
// No queue writes. Do not derive permissions from the model or a matched receipt.
export function route(input){
 need(exact(input,['request','receipt','destinations']),'Supply the current request, receipt and host destinations')
 const {request,receipt,destinations}=input
 const names=['accept_check','human_review','resolve','reject']
 // Snapshot each label once. Never let a serializer replace the checked map.
 const labels=memoryPolicy(485,exact(destinations,names)?Object.fromEntries(names.map(k=>[k,tag(destinations[k])])):{})
 let current=null
 try{current=verify({request,receipt})}catch{}
 return memoryPolicy(75,{destinations:labels,current})
}
