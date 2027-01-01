// First Motion Protocol · Frank Sharpe · MIT. Local evidence only. No execution, edits or permissions.
import {advise} from './advisor.mjs'
// Blood scans ASCII identifiers. Keep a byte per UTF-16 unit of the folded text,
// including two for a supplementary character. Non-ASCII whitespace is a
// separator but cannot indent a nested body like an actual tab or space.
const searchable=s=>s.replace(/[^\S\x00-\x7f]/g,'\r').replace(/[^\t-\r\x20-\x7e]/g,'?')

// Keep multiline anchors distinct from other Unicode spaces.
const lexical=s=>s.replace(/[\u2028\u2029]/g,'\r').replace(/[^\S\x00-\x7f]/g,'\v').replace(/[^\t-\r\x20-\x7e]/g,'?')

// Preserve ECMAScript case folding, capture boundaries and exact path order.
// Blood builds the bounded literal probe and all file and identifier weights.
export function prioritize(issue,files){
 const lower=issue.toLowerCase(),title=issue.split('\n',1)[0]
 const attr=title.match(/\b([A-Z]\w{2,})\s+\w+\s+attribute\b/)?.[1]
 const shape=title.match(/^([A-Z][A-Za-z0-9_]{2,55})\b/)?.[1]
 const stack=Array.from(issue.matchAll(/File\s+["']([^"'\n]+\.py)["'],\s*line\s+\d+/g),m=>m[1].replaceAll('\\','/'))
 const trace=!!stack.length||/Traceback \(most recent call last\)|\.py\s+in\s+\w+\(/i.test(issue)
 const ascii=files.every(({file})=>!/[\x80-\uffff]/.test(file)),listed=lower.replaceAll('\\','/')
 const paths=files.map(({file,source})=>{
   const path=file.toLowerCase(),parts=path.split('/')
   return {pathKey:ascii?file:Buffer.from(file,'utf16le').swap16().toString('hex'),
     stem:parts.at(-1).slice(0,-3),parent:String(parts.at(-2)),mentioned:listed.includes(path),
     frame:stack.findLastIndex(p=>p===file||p.endsWith('/'+file))+1,
     hasAttribute:!!attr&&source.includes('class '+attr+'('),
     hasShape:!!shape&&(source.includes('class '+shape+'(')||source.includes('class '+shape+':'))}
 })
 const {query,markers}=advise(325,JSON.stringify({original:searchable(issue.slice(0,8000)),folded:lexical(lower.slice(0,8000)),
   lower:lower.toWellFormed().replace(/[^\S\x00-\x7f]/g,'\r'),
   head:searchable(issue.slice(0,6000).toLowerCase()),tail:searchable(issue.slice(-2400).toLowerCase()),
   paths,trace,attribute:attr?.toLowerCase(),leading:shape?.toLowerCase()}),1048576)
 const probe=markers.length?new RegExp(markers.join('|')):null
 if(probe)files.forEach(({source},i)=>{
   const text=source.toLowerCase()
   if(probe.test(text))query.sources[i].text=searchable(text)
 })
 return advise(51,JSON.stringify(query)).map(({index,hits})=>{
   const {file,source}=files[index]
   return {file,hits:hits.map(({line,start,end})=>({line,text:source.slice(start,end).trim().slice(0,155)}))}
 })
}

// Inspect the minimal changed lines, independent of the supplied replacement's padding.
function delta(old,now,cut){
 // The editor has already proved the untouched ends for a single replacement.
 // For multiple edits the ordinary scan is still required.
 let a=cut?.left??0,b=cut?.right??0
 while(a<old.length && a<now.length && old.charCodeAt(a)===now.charCodeAt(a))a++
 b=Math.min(b,old.length-a,now.length-a)
 while(b<old.length-a && b<now.length-a && old.charCodeAt(old.length-b-1)===now.charCodeAt(now.length-b-1))b++
 const start=old.lastIndexOf('\n',a-1)+1
 function slice(text){const i=text.indexOf('\n',text.length-b);return text.slice(start,i<0?text.length:i)}
 return [slice(old),slice(now),now.slice(Math.max(0,start-360),now.length-b+360)]
}
// Extract paired text and ECMAScript captures without evaluating source.
// The native scan compares both sides before returning any review notes.
export function concerns(old,now,cut,issue=''){
 if(old===now)return []
 let [removed,added,context]=delta(old,now,cut)
 if(added.length+removed.length>2400){
  const only=(a,b)=>{const have=new Set(b.split('\n'));return a.split('\n').filter(line=>!have.has(line)).join('\n')}
  ;[removed,added]=[only(removed,added),only(added,removed)]
 }
 const property=/@property\s+@property\b/,descriptor=property.test(context)
 const captures={descriptor,original:descriptor&&property.test(old),
  branches:/^\s*if\b[^\n]*:\s*return\s+[^\n]+\s*else:\s*return\b/.test(removed)}
 // Only loop bounds need complete source text. For method counts keep
 // literal declaration prefixes and receiver calls, separated by newlines.
 const methods=/^\s*def\s+\w+\s*\(/m.test(added),loops=/\brange\(\s*min\(/.test(added)
 const refs=s=>loops&&s.includes('for')?lexical(s):methods?s.match(/def (?:\w+\(|_[a-z]+_)|\.\w+\(/g)?.join('\n')??'':''
 const examples=now.length<=2048&&issue.includes('assert ')
 return advise(326,[JSON.stringify(captures),lexical(removed),lexical(added),lexical(context),
   refs(old),examples?lexical(now):refs(now),examples?lexical(issue):''].join('\0'))
}
