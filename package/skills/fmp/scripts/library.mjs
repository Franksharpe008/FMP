// A vault note is inert until its precise content has been reviewed and pinned locally.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {digest,validate} from './engine.mjs'
const config=()=>path.join(process.env.FMP_HOME||path.join(os.homedir(),'.fmp'),'library.json')
export function loadLibrary() {
  if((process.env.FMP_PERSON||'local')!=='local')return {cards:[],status:'off'}
  const p=config()
  if(!fs.existsSync(p))return {cards:[],status:'off'}
  try {
    if(!path.isAbsolute(p)||fs.lstatSync(p).size>16384||!fs.lstatSync(p).isFile())throw Error()
    const index=JSON.parse(fs.readFileSync(p,'utf8'))
    if(!Array.isArray(index)||index.length>24)throw Error()
    const cards=[]
    for(const x of index) {
      try {
        if(!path.isAbsolute(x.file))continue
        const st=fs.lstatSync(x.file)
        if(!st.isFile()||st.size>65536)continue
        const raw=fs.readFileSync(x.file,'utf8')
        if(digest(raw)!==x.digest)continue
        const c=JSON.parse(raw.split('<!-- FMP record -->')[1].split('<!-- end record -->')[0].trim())
        validate(c)
        if(c.eligible===true && c.profile && c.approval && c.evidence)cards.push(c)
      }catch{}
    }
    return {cards,status:cards.length===index.length?'verified':'review needed'}
  }catch{return {cards:[],status:'unavailable'}}
}
export function toolText(event) {
  const input=event.tool_input
  if(!input||typeof input!=='object')return ''
  return [event.tool_name,input.command,input.cmd,input.file_path,input.path,input.code,input.patch]
    .filter(s=>typeof s==='string').join(' ').slice(0,32768)
}
export function guard(name,card) {
  // A tool hook supplies advice only. Never change input, grant or deny permission.
  const hint=card?'FMP · Previously tested check, only when relevant: '+JSON.stringify(card.lesson):''
  if(hint)return hint
  if(/^(apply_patch|Edit|Write|MultiEdit|NotebookEdit)$/i.test(name))
    return 'FMP · Preserve the working case. Rebuild affected steps. Verify this change on the failing case and a fresh input.'
  if(/^(Bash|exec_command|shell|shell_command)$/i.test(name))
    return 'FMP · Check the actual result before relying on it. Avoid redundant work. Measure comparable work.'
  return ''
}
