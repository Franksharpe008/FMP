// Frank Sharpe · MIT. Read-only advice before the regular Git, tests and Blood gates.
import {need,stamp} from './dev-workspace.mjs'
import {focus} from './dev-focus.mjs'
import {isDeepStrictEqual} from 'node:util'
const exact=(value,keys)=>value && typeof value==='object'&&!Array.isArray(value) && Object.keys(value).sort().join(' ')===keys
const string=s=>typeof s==='string'&&!s.includes('\0')&&Buffer.byteLength(s)<=65536
const order=(a,b)=>a.file<b.file?-1:a.file>b.file?1:0
// A title alone or a file hit alone is insufficient. Select provisionally only when
// one locally declared symbol also owns a frame in the reported traceback.
export function traceSelection(issue,sources){
 const title=new Set(issue.split('\n',1)[0].match(/[A-Za-z_]\w{2,}/g)||[])
 const frames=Array.from(issue.matchAll(/^\s*File\s+["']?([^\n"']+?\.py)(?:["'], line |:)(\d+), in ([A-Za-z_]\w*)(?=[.(\s]|$)/gm),m=>[m[1].replaceAll('\\','/'),Number(m[2]),m[3]])
 if(!frames.length||frames.length>200)return []
 const named=frames.filter(([,line,key])=>title.has(key)&&line>0)
 if(!named.length)return []
 const found=[]
 for(const {file,source} of sources){
  const lines=source.split('\n')
  for(const m of source.matchAll(/^(?:class|def|async def)[ \t]+([A-Za-z_]\w*)\b/gm)){
   const symbol=m[1]
   if(!named.some(f=>f[2]===symbol))continue
   const start=source.slice(0,m.index).split('\n').length
   let end=start
   while(end<lines.length&&(!lines[end].trim()||/^\s/.test(lines[end])))end++
   const matches=named.some(([path,line,key])=>key===symbol&&(path===file||path.endsWith('/'+file))&&line>=start&&line<=end)
   found.push({file,matches})
   if(found.length>1)return []
  }
 }
 return found[0]?.matches?[found[0].file]:[]
}
import {concerns} from './retro-evidence.mjs'
export function prepare(request,lean=false){
 need(exact(request,'issue sources task')||exact(request,'issue selected sources task'),'Expected an issue, task, approved sources and optional selection')
 const {issue,sources,task,selected}=request
 const {snapshot,candidates}=focus({issue,sources,task},false,lean===true && Array.isArray(selected) && selected.length?'snapshot':'original')
 const available=new Set(sources.map(x=>x.file))
 if(selected!==undefined)need(Array.isArray(selected)&&selected.length>=1&&selected.length<=3&&new Set(selected).size===selected.length&&selected.every(f=>available.has(f)),'Invalid source selection')
 // Eliminate a separate navigation request only when the entire approved scope fits.
 const compact=sources.length<=3 && sources.reduce((n,v)=>n+Buffer.byteLength(v.source),0)<=32768
 const files=selected?[...selected].sort():compact?[...available].sort():traceSelection(issue,sources)
 const mode=selected?'selected':compact?'complete':files.length?'trace':'navigate'
 const brief={format:'fmp/repair/1',task,mode,snapshot,files,permission:false}
 if(!files.length)return {...brief,candidates}
 return brief
}
export function check(request,lean=false){
 need(exact(request,'context prior proposal'),'Expected a current context, prior and proposal')
 const {context,prior,proposal:p}=request
 const now=prepare(context,lean)
 need(isDeepStrictEqual(now,prior),'Stale scope or assignment. Prepare again.')
 need(now.files.length,'Select approved source files before proposing a change')
 const base={task:now.task,scope:stamp(now),permission:false}
 const stop=(reason,action='revise')=>({...base,action,reason})
 need(exact(p,'decision edits expected missing_context preserve') && Array.isArray(p.edits)&&
  [p.expected,p.preserve,p.missing_context].every(string),'Malformed repair proposal')
 if(p.decision==='hold'){
  need(!p.edits.length&&p.missing_context.trim(),'A hold requires a reason and no edits')
  return stop('missing context','hold')
 }
 need(p.decision==='propose'&&!p.missing_context.trim(),'Invalid repair decision')
 if(!p.expected.trim()||!p.preserve.trim())return stop('state intended change and preserved behavior')
 if(!p.edits.length)return stop('empty proposal')
 need(p.edits.length<=20,'Too many replacements')
 const originals=new Map(context.sources.filter(s=>now.files.includes(s.file)).map(s=>[s.file,s.source]))
 const map=new Map(originals)
 let cut
 for(const e of p.edits){
  need(exact(e,'after before file')&&originals.has(e.file)&&string(e.before)&&string(e.after),'Invalid or unassigned replacement')
  if(!e.before)return stop('empty anchor')
  const text=map.get(e.file),idx=text.indexOf(e.before)
  if(idx<0||text.indexOf(e.before,idx+1)>=0)return stop('use a unique current anchor')
  const changed=text.slice(0,idx)+e.after+text.slice(idx+e.before.length)
  need(Buffer.byteLength(changed)<=Buffer.byteLength(originals.get(e.file))+14000,'Excessive change')
  if(lean===true && p.edits.length===1)cut={left:idx,right:text.length-idx-e.before.length}
  map.set(e.file,changed)
 }
 const updated=[...map].filter(([file,source])=>originals.get(file)!==source).map(([file,source])=>({file,digest:stamp(source)})).sort(order)
 if(!updated.length)return stop('changes cancel')
 const notes=lean===true?updated.flatMap(({file})=>concerns(originals.get(file),map.get(file),cut,context.issue).map(reason=>({file,reason}))):[]
 // An additional review request never cancels the real automated tests.
 return {...base,...(lean===true?{screen:notes.length?'revise':'test',notes}:{}),action:'test',proposal:stamp([p.expected,p.preserve,p.edits.map(e=>[e.file,e.before,e.after])]),updated}
}
