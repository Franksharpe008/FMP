// Frank Sharpe · First Move Protocol · MIT
// One read-only task. The receiving host supplies its own current request.
// The digest binds data to a revision. It is neither permission nor authentication.
import {isDeepStrictEqual} from 'node:util'
import {cycle} from './cycle.mjs'
import {handoffGate,digest,stableJSON} from './engine.mjs'
const need=(test,reason)=>{if(!test)throw Error(reason)}
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const tag=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/.test(x)
const cap=2097152
// Project validated batch records into the same sorted JSON order as stableJSON.
// Other shapes still take the generic path. Validation never relies on the digest.
function batchKey(request){
 const {id,protocol,revision,task:{batch,goal}}=request
 const {expected,returned}=batch
 return JSON.stringify({id,protocol,revision,task:{batch:{
   expected:expected.map(({id,keep,run,value})=>({id,keep,run,value})),
   returned:returned.map(({id,run,value})=>({id,run,value}))
 },goal}})
}
export function exchange(request){
 need(exact(request,['protocol','id','revision','task']),'Supply protocol, id, revision and task')
 const {protocol,id,revision,task}=request
 need(protocol==='fmp/1'&&tag(id)&&tag(revision),'Unknown protocol or invalid identifiers')
 need(task&&typeof task==='object'&&!Array.isArray(task)&&!Object.hasOwn(task,'previous'),'Read-only task required')
 const batchOnly=exact(task,['goal','batch'])
 const key=batchOnly?null:stableJSON(request)
 if(!batchOnly)need(Buffer.byteLength(key)<=cap&&isDeepStrictEqual(JSON.parse(key),request),'Expected up to 2 MiB of finite JSON data')
 const report=JSON.parse(JSON.stringify(cycle(task,process.cwd())))
 const canonical=batchOnly?batchKey(request):key
 const action=handoffGate(true,report.state==='checked',Boolean(report.result?.inspiration||report.result?.originality))
 need(action!=='reject','Incomplete evidence')
 const receipt={protocol,id,revision,requestDigest:digest(canonical),action,report}
 need(Buffer.byteLength(canonical)+Buffer.byteLength(JSON.stringify(receipt))+24<=cap,'Split work into smaller requests to enable verification')
 return receipt
}
export function verify(input){
 need(exact(input,['request','receipt']),'Supply the current request and received receipt')
 const expected=exchange(input.request)
 need(handoffGate(isDeepStrictEqual(expected,input.receipt),expected.report.state==='checked',Boolean(expected.report.result?.inspiration||expected.report.result?.originality))===expected.action,'Receipt differs from the current task. Recheck the source.')
 const {protocol,id,revision,action}=expected
 return {protocol,id,revision,action,matched:true}
}

// Resolve labels from the receiving host only. Labels are data, never commands.
// No queue writes. Do not derive permissions from the model or a matched receipt.
export function route(input){
 need(exact(input,['request','receipt','destinations']),'Supply the current request, receipt and host destinations')
 const {request,receipt,destinations}=input
 const names=['accept_check','human_review','resolve','reject']
 need(exact(destinations,names)&&names.every(n=>tag(destinations[n]))&&new Set(names.map(n=>destinations[n].toLowerCase())).size===4,'Provide four distinct local labels')
 try{
  const current=verify({request,receipt})
  return {...current,destination:destinations[current.action]}
 }catch{
  return {protocol:'fmp/1',matched:false,action:'reject',destination:destinations.reject}
 }
}
