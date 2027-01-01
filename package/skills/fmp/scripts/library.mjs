// A vault note is inert until its precise content has been reviewed and pinned locally.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {digest} from './engine.mjs'
import {facts} from './intent.mjs'
import {advise} from './advisor.mjs'
const config=()=>path.join(process.env.FMP_HOME||path.join(os.homedir(),'.fmp'),'library.json')
export function loadLibrary(){return pinned()}
export function pinned(lookup) {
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
        if(c.eligible===true && c.profile && c.approval && c.evidence)cards.push(c)
      }catch{}
    }
    if(!cards.length)return {cards,status:index.length?'review needed':'verified'}
    const {indices,status}=advise(381,JSON.stringify({count:index.length,...lookup,cards:cards.map(c=>facts(c,!!lookup))}))
    return {cards:indices.map(i=>cards[i]),status}
  }catch{return {cards:[],status:'unavailable'}}
}
export function toolText(event) {
  const input=event.tool_input
  if(!input||typeof input!=='object')return ''
  return [event.tool_name,input.command,input.cmd,input.file_path,input.path,input.code,input.patch]
    .filter(s=>typeof s==='string').join(' ').slice(0,32768)
}
export function guard(name,card) {
  return advise(93,JSON.stringify({kind:'tool',name:String(name),lesson:card?JSON.stringify(card.lesson):''}))
}
