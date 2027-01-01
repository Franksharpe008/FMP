// First Motion Protocol · Frank Sharpe · MIT
// Rank approved source text, never execute it. A map cannot authorize an edit.
import {need,rel,id,stamp} from './dev-workspace.mjs'
import {isDeepStrictEqual} from 'node:util'
import {advise} from './advisor.mjs'
const order=(a,b)=>a.file<b.file?-1:a.file>b.file?1:0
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
 need(req&&Object.keys(req).sort().join(' ')===(verify?'issue prior sources task':'issue sources task'),'Only issue, task and approved sources are accepted')
 const {task,issue,sources}=req
 id(task)
 need(typeof issue==='string'&&issue.trim()&&issue.length<=65536&&!issue.includes('\0'),'Supply a bounded issue description')
 need(Array.isArray(sources)&&sources.length>0&&sources.length<=512,'Supply an explicit source set')
 const paths=new Set()
 let bytes=0
 for(const src of sources){
  need(src&&Object.keys(src).sort().join(' ')==='file source','Invalid source')
  const file=rel(src.file)
  need(/^[a-zA-Z0-9_][\w./-]*\.py$/.test(file)&&!/(^|\/)(tests?|test_[^/]*|[^/]*_test\.py)(\/|$)/i.test(file)&&!paths.has(file),'Use unique Python source paths outside test directories')
  paths.add(file)
  need(typeof src.source==='string'&&!src.source.includes('\0')&&(bytes+=Buffer.byteLength(src.source))<=2000000,'Invalid or excessive source bytes')
 }
 const files=sources.map(({file,source})=>({file,source})).sort(order)
 const candidates=mode==='snapshot'&&!verify?[]:mode==='priority'?prioritize(issue,files):shortlist(issue,files)
 const result={format:'fmp/focus/1',task,snapshot:stamp([task,issue,files]),candidates,permission:false}
 if(!verify)return result
 need(isDeepStrictEqual(result,req.prior),'Changed source, issue, assignment or proposed map. Recompute.')
 return {task,matched:true,permission:false}
}
