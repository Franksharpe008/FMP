// Frank Sharpe · MIT. Intern exact local names, passing only identities and text signals.
import {memoryPolicy} from './memory-port.mjs'
const text=x=>typeof x==='string'&&x.trim()&&x.length<=512
export function audit({messages=[],runs=[],repositories=[],checkouts=[]}){
 for(const a of [messages,runs,repositories,checkouts])if(!Array.isArray(a)||a.length>5000)throw Error('Invalid row count')
 const ids=new Map()
 function id(x){
  if(!ids.has(x))ids.set(x,ids.size+1)
  return ids.get(x)
 }
 const name=x=>text(x)?id(x.toLowerCase()):0
 const key=({repo,workflow,ref,commit})=>({
  group:[repo,workflow,ref].every(text)?id(JSON.stringify([repo.toLowerCase(),workflow,ref])):0,
  commit:typeof commit==='string'&&commit.length<=64?commit.toWellFormed():''})
 const notices=messages.map(m=>{
  const s=(m.subject??'').toLowerCase(),b=(m.summary??'').toLowerCase()
  if(m.repo||s.includes('run failed'))return {alert:key(m)}
  return {delivery:/delivery status.*failure|undeliverable|mail delivery failed/.test(s),
   correction:/\b(?:correction|corrected)\b/.test(s),interview:/\binterview\b/.test(s),
   invitation:/\b(?:invitation|reminder|confirmation|schedule|scheduling|notification)\b/.test(s),
   marketplace:b.includes('marketplace'),skill:b.includes('skill'),applying:b.includes('applying'),role:b.includes('role')}
 })
 return memoryPolicy(407,{notices,runs:runs.map(r=>({...key(r),status:text(r.status)?r.status.slice(0,8).toWellFormed():'',
  order:Number.isSafeInteger(r.order)?r.order:null})),
  repos:repositories.map(r=>({id:name(r.name),tests:r.testScript===true,docs:!!(r.manifest||r.readme)})),
  copies:checkouts.map(c=>({id:name(c.name),tests:c.tests===true,partial:typeof c.partial==='boolean'?c.partial:null}))},1048576)
}
