// First Move Protocol · Frank Sharpe · MIT
// Rank approved source text, never execute it. A map cannot authorize an edit.
import {need,rel,id,stamp} from './dev-workspace.mjs'
import {isDeepStrictEqual} from 'node:util'
const ignored=new Set('the for from self that with this and error import def class return none true false not are was when should would using use can code file line python usr site packages tmp some has but is current actual expected any have there only test tests module other new example this issue working does see one which than will get while its what'.split(' '))
function words(s){
 const tokens=s.toLowerCase().match(/[a-z][a-z0-9_]{2,63}/g)??[]
 return new Set(tokens.filter(x=>!ignored.has(x)))
}
const order=(a,b)=>a.file<b.file?-1:a.file>b.file?1:0
function shortlist(issue,sources){
 const title=words(issue.split('\n',1)[0])
 const query=new Set([...title,...words(issue.slice(0,10000)),...words(issue.slice(-3000))].slice(0,280))
 const paths=issue.replaceAll('\\','/').toLowerCase()
 const freq=new Map()
 const docs=sources.map(({file,source})=>{
  const matches=[...words(source)].filter(t=>query.has(t))
  for(const t of matches)freq.set(t,(freq.get(t)||0)+1)
  return {file,source,matches}
 })
 const scored=[]
 for(const {file,source,matches}of docs){
  const ref=paths.includes(file.toLowerCase())
  if(!ref&&!matches.length)continue
  const weights=new Map(matches.map(t=>[t,(1+Math.log((1+docs.length)/(1+freq.get(t))))*(title.has(t)?3:1)*(t.includes('_')?1.7:1)]))
  const lines=source.split('\n')
  const windows=[]
  for(let idx=0;idx<lines.length;idx++){
   const line=lines[idx]
   let score=0
   for(const t of words(line))score+=weights.get(t)||0
   if(!score)continue
   if(/^\s*(?:async\s+)?(?:class|def)\s+/.test(line))score*=2.4
   if(/^\s*(?:from |import |#)/.test(line))score*=.45
   windows.push({line:idx+1,text:line.trim().slice(0,155),score})
  }
  windows.sort((a,b)=>b.score-a.score||a.line-b.line)
  const hits=[]
  for(const row of windows){
   if(hits.every(p=>Math.abs(p.line-row.line)>3))hits.push(row)
   if(hits.length===3)break
  }
  const rank=(ref?60:0)+hits.reduce((total,r,i)=>total+r.score/(1+i),0)+[...weights.values()].reduce((a,b)=>a+b,0)*.32
  if(rank>0)scored.push({file,rank,hits:hits.map(({line,text})=>({line,text}))})
 }
 return scored.sort((a,b)=>b.rank-a.rank||order(a,b)).slice(0,10).map(({file,hits})=>({file,hits}))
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
