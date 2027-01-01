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
 const stack=Array.from(issue.matchAll(/File\s+["']([^"'\n]+\.py)["'],\s*line\s+\d+/g),m=>m[1])
 const trace=/Traceback \(most recent call last\)|\.py\s+in\s+\w+\(/i.test(issue)
 const ascii=files.every(({file})=>!/[\x80-\uffff]/.test(file))
 const paths=files.map(({file,source})=>({
   file,folded:file.toLowerCase(),key:ascii?'':Buffer.from(file,'utf16le').swap16().toString('hex'),
   hasAttribute:!!attr&&source.includes('class '+attr+'('),
   hasShape:!!shape&&(source.includes('class '+shape+'(')||source.includes('class '+shape+':'))
 }))
 const {query,markers}=advise(671,JSON.stringify({original:searchable(issue.slice(0,8000)),folded:lexical(lower.slice(0,8000)),
   lower:lower.toWellFormed(),
   head:searchable(issue.slice(0,6000).toLowerCase()),tail:searchable(issue.slice(-2400).toLowerCase()),
   paths,trace,stack,attribute:attr?.toLowerCase(),leading:shape?.toLowerCase()}),1048576)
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

// Keep the exact UTF-16 units of every edit, even a split surrogate.
export const units=text=>Buffer.from(text,'utf16le').toString('base64')
export const screenIssue=issue=>issue.includes('assert ')?lexical(issue):''
export function concerns(old,now,cut,issue=''){
 if(old===now)return []
 return advise(514,[JSON.stringify(cut??{}),units(old),units(now),screenIssue(issue)].join('\0'))
}
