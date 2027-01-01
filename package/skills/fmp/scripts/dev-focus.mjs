// First Motion Protocol · Frank Sharpe · MIT
// Rank approved source text, never execute it. A map cannot authorize an edit.
import {worktree,verifiedSources,stamp,keys} from './dev-workspace.mjs'
import {advise} from './advisor.mjs'
// Preserve JS case folding and whitespace for non-ASCII characters. Original
// case still matters for declaration and import prefixes in the Blood scan.
const lexical=s=>s.replace(/[^\x09-\x0d\x20-\x7e]+/g,v=>v.toLowerCase().replace(/\s/gu,'\r').replace(/[^a-z\r]/g,'?'))
function shortlist(issue,sources){
 const paths=issue.replaceAll('\\','/').toLowerCase()
 const files=sources.map(({file,source})=>({text:lexical(source),mentioned:paths.includes(file.toLowerCase())}))
 const parts=[issue.split('\n',1)[0],issue.slice(0,10000),issue.slice(-3000)].map(lexical)
 const frequency=Array.from({length:files.length+1},(_,i)=>1+Math.log((files.length+1)/(i+1)))
 return advise(95,JSON.stringify({issue:parts,files,frequency})).map(({index,hits})=>{
  const {file,source}=sources[index],lines=source.split('\n')
  return {file,hits:hits.map(({line})=>({line,text:lines[line-1].trim().slice(0,155)}))}
 })
}
import {prioritize} from './retro-evidence.mjs'
export function focus(req,verify=false,mode='original'){
 const {task,issue,sources}=req??{}
 const name=x=>typeof x==='string'&&x.length<240?x:''
 const size=typeof issue==='string'&&!issue.includes('\0')&&issue.trim()?issue.length:0
 const rows=Array.isArray(sources)&&sources.length<=512?sources.map(src=>
  keys(src)==='file source'?{file:name(src.file),bytes:typeof src.source==='string'&&!src.source.includes('\0')?Buffer.byteLength(src.source):null}:null):[]
 const fields=keys(req)
 const {order}=worktree(553,{task:name(task),size,verify:!!verify,rows,
  keys:/^issue (prior )?sources task$/.test(fields)?fields:''})
 const files=order.map(i=>({file:sources[i].file,source:sources[i].source}))
 const candidates=mode==='snapshot'&&!verify?[]:mode==='priority'?prioritize(issue,files):shortlist(issue,files)
 const result={format:'fmp/focus/1',task,snapshot:stamp([task,issue,files]),candidates,permission:false}
 return verify?verifiedSources(result,req.prior):result
}
