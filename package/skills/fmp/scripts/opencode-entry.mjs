// FMP · Frank Sharpe · MIT. OpenCode v2 server plugin.
import {entry,marker} from './task-entry.mjs'
export function annotate(event){
  const list=event?.messages
  if(!Array.isArray(list))return
  const parts=list.findLast(m=>m?.role==='user')?.content
  if(!Array.isArray(parts)||parts.some(p=>p?.type==='text'&&p.text?.startsWith?.(marker)))return
  const part=parts.findLast(p=>p?.type==='text'&&typeof p.text==='string'&&p.text.trim()&&!p.synthetic)
  if(!part)return
  const text=entry(part.text)
  if(text)parts.unshift({type:'text',text})
}
export default {
  id:'fmp-entry',
  async setup(ctx){
    if(typeof ctx?.session?.hook!=='function')return
    await ctx.session.hook('context',event=>{
      try{annotate(event)}catch{}
    })
  }
}
