// First Motion Protocol · Frank Sharpe · MIT. Local evidence only. No execution, edits or permissions.
import {advise} from './advisor.mjs'
// Blood scans ASCII identifiers. Keep a byte per UTF-16 unit of the folded text,
// including two for a supplementary character. Non-ASCII whitespace is a
// separator but cannot indent a nested body like an actual tab or space.
const searchable=s=>s.replace(/[^\S\x00-\x7f]/g,'\r').replace(/[^\t-\r\x20-\x7e]/g,'?')

// Keep multiline anchors distinct from other Unicode spaces.
const lexical=s=>s.replace(/[\u2028\u2029]/g,'\r').replace(/[^\S\x00-\x7f]/g,'\v').replace(/[^\t-\r\x20-\x7e]/g,'?')

// The host slices the original stack paths and tests source declarations.
export function prioritize(issue,files){
 const lower=issue.toLowerCase(),view=issue.replace(/[^\t-\r\x20-\x7e\s\u0130\u212a]/g,'?')
 const {stack,...facts}=advise(910,view,view.length*2+163840)
 const {attribute,leading}=facts
 const paths=files.map(({file,source})=>({
   file,folded:file.toLowerCase(),
   key:file.isWellFormed()?undefined:Buffer.from(file,'utf16le').swap16().toString('hex'),
   hasAttribute:!!attribute&&source.includes('class '+attribute+'('),
   hasShape:!!leading&&(source.includes('class '+leading+'(')||source.includes('class '+leading+':'))
 }))
 const {query,markers}=advise(911,JSON.stringify({...facts,lower:lower.toWellFormed(),
   paths,stack:stack.map(([start,end])=>issue.slice(start,end))}),1048576)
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
