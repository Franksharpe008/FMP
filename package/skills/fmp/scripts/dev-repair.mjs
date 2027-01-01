// First Motion Protocol · Frank Sharpe · MIT. Only the host reads files and computes receipt tags.
import {need,stamp} from './dev-workspace.mjs'
import {focus} from './dev-focus.mjs'
import {campaign} from './dev-cycle.mjs'
import {concerns} from './retro-evidence.mjs'
import {isDeepStrictEqual} from 'node:util'
const exact=(value,keys)=>value && typeof value==='object'&&!Array.isArray(value) && Object.keys(value).sort().join(' ')===keys
const string=s=>typeof s==='string'&&!s.includes('\0')&&Buffer.byteLength(s)<=65536

// Extract Python traceback syntax and definition extents. Keep the first
// declaration and a duplicate flag per symbol, even across different files.
function selection(issue,sources,selected,traceOnly){
 const title=issue.split('\n',1)[0].match(/[A-Za-z_]\w{2,}/g)||[]
 const frames=Array.from(issue.matchAll(/^\s*File\s+["']?([^\n"']+?\.py)(?:["'], line |:)(\d+), in ([A-Za-z_]\w*)(?=[.(\s]|$)/gm),
  m=>({path:m[1].replaceAll('\\','/'),line:Math.min(Number(m[2]),Number.MAX_SAFE_INTEGER),symbol:m[3]}))
 const symbols=new Set(frames.map(f=>f.symbol)),defs=new Map()
 if(symbols.size&&selected===undefined)for(const {file,source} of sources){
  const lines=source.split('\n')
  let start=1,offset=0
  for(const m of source.matchAll(/^(?:class|def|async def)[ \t]+([A-Za-z_]\w*)\b/gm)){
   const symbol=m[1]
   if(!symbols.has(symbol))continue
   if(defs.has(symbol)){defs.get(symbol).multiple=true;continue}
   while(offset+lines[start-1].length<m.index){offset+=lines[start-1].length+1;start++}
   let end=start
   while(end<lines.length&&(!lines[end].trim()||/^\s/.test(lines[end])))end++
   defs.set(symbol,{file,symbol,start,end,multiple:false})
  }
 }
 if(selected!==undefined)need(Array.isArray(selected)&&selected.every(f=>typeof f==='string'),'Invalid source selection')
 return campaign(88,{available:sources.map(x=>x.file),size:sources.reduce((n,v)=>n+Buffer.byteLength(v.source),0),
  selected:selected??null,traceOnly,title,frames,declarations:[...defs.values()]})
}
export function traceSelection(issue,sources){return selection(issue,sources,undefined,true).files}
export function prepare(request,lean=false){
 need(exact(request,'issue sources task')||exact(request,'issue selected sources task'),'Expected an issue, task, approved sources and optional selection')
 const {issue,sources,task,selected}=request
 const {snapshot,candidates}=focus({issue,sources,task},false,lean===true && Array.isArray(selected) && selected.length?'snapshot':'original')
 const {mode,files}=selection(issue,sources,selected,false)
 const brief={format:'fmp/repair/1',task,mode,snapshot,files,permission:false}
 return files.length?brief:{...brief,candidates}
}

// Transfer code units losslessly through JSON. A replacement can start or
// end between surrogate halves. Only the returned texts enter the receipt.
const units=text=>Buffer.from(text,'utf16le').toString('base64')
export function check(request,lean=false){
 need(exact(request,'context prior proposal'),'Expected a current context, prior and proposal')
 const {context,prior,proposal:p}=request
 const now=prepare(context,lean)
 need(isDeepStrictEqual(now,prior),'Stale scope or assignment. Prepare again.')
 need(now.files.length,'Select approved source files before proposing a change')
 const base={task:now.task,scope:stamp(now),permission:false}
 need(exact(p,'decision edits expected missing_context preserve') && Array.isArray(p.edits)&&
  [p.expected,p.preserve,p.missing_context].every(string),'Malformed repair proposal')
 const edits=p.edits.slice(0,20).map(e=>exact(e,'after before file')&&typeof e.file==='string'&&string(e.before)&&string(e.after)
  ?{file:e.file,before:units(e.before),after:units(e.after)}:{file:'',before:'',after:''})
 const sources=new Map(context.sources.map(s=>[s.file,s.source]))
 const originals=now.files.filter(file=>edits.some(e=>e.file===file)).map(file=>({file,text:units(sources.get(file))}))
 const bytes=originals.reduce((n,e)=>n+Buffer.byteLength(sources.get(e.file)),0)
 const result=campaign(89,{decision:typeof p.decision==='string'?p.decision:'',missing:!!p.missing_context.trim(),
  expected:!!p.expected.trim(),preserve:!!p.preserve.trim(),count:p.edits.length,edits,originals},Math.ceil(bytes*8/3)+131072)
 if(result.action!=='test')return {...base,action:result.action,reason:result.reason}
 const cut=p.edits.length===1?{left:result.left,right:result.right}:undefined
 const notes=[]
 const updated=result.updated.map(({file,text})=>{
  const source=Buffer.from(text,'base64').toString('utf16le')
  if(lean===true)for(const reason of concerns(sources.get(file),source,cut,context.issue))notes.push({file,reason})
  return {file,digest:stamp(source)}
 })
 return {...base,...(lean===true?{screen:notes.length?'revise':'test',notes}:{}),action:'test',proposal:stamp([p.expected,p.preserve,p.edits.map(e=>[e.file,e.before,e.after])]),updated}
}
