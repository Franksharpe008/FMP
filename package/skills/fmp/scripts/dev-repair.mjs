// First Motion Protocol · Frank Sharpe · MIT. Only the host reads files and computes receipt tags.
import {need,stamp,exact} from './dev-workspace.mjs'
import {focus} from './dev-focus.mjs'
import {campaign} from './dev-cycle.mjs'
import {advise} from './advisor.mjs'
import {units,screenIssue} from './retro-evidence.mjs'
import {isDeepStrictEqual} from 'node:util'
const string=s=>typeof s==='string'&&!s.includes('\0')&&Buffer.byteLength(s)<=65536

// Preserve JavaScript line boundaries and leading whitespace. Lengths
// delimit each source without a second JSON copy of the entire inventory.
const lexical=text=>text.replace(/[^\S\t-\r ]/g,c=>/[\u2028\u2029]/.test(c)?'\r':'\v')
function selection(issue,sources,selected,traceOnly){
 const title=issue.split('\n',1)[0]
 const frames=Array.from(issue.matchAll(/^\s*File\s+["']?([^\n"']+?\.py)(?:["'], line |:)(\d+), in ([A-Za-z_]\w*)(?=[.(\s]|$)/gm),
  m=>m.slice(1))
 if(selected!==undefined)need(Array.isArray(selected)&&selected.every(f=>typeof f==='string'),'Invalid source selection')
 const texts=frames.length&&selected===undefined?sources.map(x=>lexical(x.source)):[]
 const header={available:sources.map(x=>x.file),size:sources.reduce((n,v)=>n+Buffer.byteLength(v.source),0),
  selected:selected??null,traceOnly,title,frames,lengths:texts.map(s=>Buffer.byteLength(s))}
 const result=advise(672,JSON.stringify(header)+'\n'+texts.join(''))
 need(!result.error&&result.permission===false,result.error||'Invalid source selection')
 return result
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
 const proposal={decision:typeof p.decision==='string'?p.decision:'',missing:!!p.missing_context.trim(),
  expected:!!p.expected.trim(),preserve:!!p.preserve.trim(),count:p.edits.length,edits,originals}
 const result=campaign(574,{proposal,issue:lean===true?screenIssue(context.issue):null},131072)
 if(result.action!=='test')return {...base,action:result.action,reason:result.reason}
 const {screen,notes,updated}=result
 return {...base,...(screen?{screen,notes}:{}),action:'test',proposal:stamp([p.expected,p.preserve,p.edits.map(e=>[e.file,e.before,e.after])]),updated}
}
