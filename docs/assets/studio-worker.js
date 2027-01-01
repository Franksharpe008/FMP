// First Motion Protocol · Frank Sharpe · MIT
// Model requests are constant. The editor is local and model assets are pinned.
// Keep inference inside this worker so Stop can release a partial load or running inference.
import './detail.js'
import { Wllama } from './wllama-4.1.0.js'
const small={
  url:'https://huggingface.co/LiquidAI/LFM2.5-350M-GGUF/resolve/657e078c94084481950a2d555a941481f715536b/LFM2.5-350M-Q4_K_M.gguf',
  size:229312224,sha:'7e6f72643caafc9a68256686638c4d7916f2cec76d1df478d4c3ddcd95a6aed4'
}
const large={
  url:'https://huggingface.co/LiquidAI/LFM2.5-1.2B-Instruct-GGUF/resolve/8ed288026e23958ad9dfa92d53ed773a8eee7125/LFM2.5-1.2B-Instruct-Q4_K_M.gguf',
  size:730895168,sha:'b1b3de114215d9507409a662a501a631095a479a419584e8a2ded6304b19b4f5'
}
let model=small
const main={
  url:'https://cdn.jsdelivr.net/npm/@wllama/wllama@4.1.0/esm/wasm/wllama.wasm',
  size:10126184,sha:'4479bbad00e1d88b434c846313ceac3e47b4fb96107e691546e78ea3d99f62f5'
}
const compat={
  url:'https://cdn.jsdelivr.net/npm/@wllama/wllama-compat@4.1.0/wasm/wllama.wasm',
  size:16841276,sha:'2e2607e958db4acb1938fdda61bced292eefbde8d79bb6e3293db2392be8cd3d'
}
let engine,cache,hadError=false
const quiet=()=>{}
const logger={debug:quiet,log:quiet,warn:quiet,error:quiet}
function notify(phase,details={}){postMessage({phase,...details})}
async function retrieve(asset,offset,total){
  let response
  try{response=await cache?.match(asset.url)}catch{}
  const saved=!!response
  if(!response){
    const stop=new AbortController()
    const timer=setTimeout(()=>stop.abort(),45000)
    try{response=await fetch(asset.url,{credentials:'omit',referrerPolicy:'no-referrer',signal:stop.signal})}
    finally{clearTimeout(timer)}
  }
  if(!response?.ok||!response.body) throw Error('network')
  const reader=response.body.getReader(), bytes=new Uint8Array(asset.size)
  let pos=0, last=-1
  while(true){
    const {done,value}=await reader.read()
    if(done)break
    if(pos+value.length>bytes.length)throw Error('integrity')
    bytes.set(value,pos);pos+=value.length
    const percent=Math.floor((offset+pos)*100/total)
    if(percent!==last){notify('progress',{saved,percent,bytes:offset+pos,total});last=percent}
  }
  notify('checking',{saved})
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
  if(pos!==asset.size||hash!==asset.sha){
    if(saved)await cache.delete(asset.url)
    throw Error('integrity')
  }
  const blob=new Blob([bytes],{type:asset===model?'application/octet-stream':'application/wasm'})
  if(!saved&&cache)try{await cache.put(asset.url,new Response(blob))}catch{}
  return blob
}
async function load(size){
  await openEditor()
  model=size==='detail'?large:small
  try{cache=await caches.open('fmp-studio-v1')}catch{}
  const probe=new Wllama({default:main.url},{suppressNativeLog:true,logger})
  probe.setCompat({wasm:compat.url})
  const runtime=probe.getWorkerResources().compat?compat:main
  const total=runtime.size+model.size
  const binary=await retrieve(runtime,0,total)
  const weights=await retrieve(model,runtime.size,total)
  notify('starting')
  const wasm=URL.createObjectURL(binary)
  try{
    engine=new Wllama({default:wasm},{suppressNativeLog:true,logger})
    engine.setCompat({wasm})
    await engine.loadModel([weights],{n_ctx:2048,n_batch:128,n_threads:1,n_gpu_layers:0,warmup:false,ctx_shift:false})
  }finally{URL.revokeObjectURL(wasm)}
  notify('ready')
}
// The same Blood editor serves chat, drafts and scene comparisons in this worker.
let editor
const encode=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true})
async function openEditor(){
  const asset=await fetch(new URL('./studio.wasm?v=1',import.meta.url))
  if(!asset.ok)throw Error('network')
  const {instance}=await WebAssembly.instantiate(await asset.arrayBuffer(),{})
  editor=instance.exports
  editor.__wasm_call_ctors?.()
}
function decide(action,data){
  const src=encode.encode(JSON.stringify(data)),cap=Math.max(16384,4*src.length)
  if(src.length>1048576)throw Error('length')
  const n=src.length+cap,ptr=editor.blood_alloc(n,16)>>>0
  if(!ptr)throw Error('runtime')
  try{
    new Uint8Array(editor.memory.buffer,ptr,src.length).set(src)
    const out=ptr+src.length,len=editor.compose(action,ptr,src.length,out,cap)
    if(len<=0||len>cap)throw Error('runtime')
    return JSON.parse(decode.decode(new Uint8Array(editor.memory.buffer,out,len)))
  }finally{editor.blood_free(ptr,n)}
}
const clean=s=>s.replace(/<\|[^|]{0,50}\|>/g,' ').replace(/\s+/g,' ').trim()
async function write(messages,i,seed){
  if((await engine.tokenize(messages.map(x=>x.content).join('\n'))).length>1830)throw Error('length')
  let text='',limit=false
  await engine.createChatCompletion({
    messages,temperature:model===large?0.46:0.54,top_k:50,top_p:0.93,penalty_repeat:1.11,
    seed, max_tokens:94,stream:true,onData:chunk=>{
      const part=chunk.choices?.[0]
      if(part?.finish_reason==='length')limit=true
      if(!part?.delta?.content)return
      text+=part.delta.content
      if(i!==null)notify('words',{i,text:clean(text).slice(0,300)})
    }
  })
  text=clean(text).replace(/^(?:[-*#]\s+)+/,'').replace(/\*\*/g,'')
  if(limit||text.length>300){
    const complete=text.slice(0,300).match(/^.*[.!?。！？](?=\s|$)/u)
    if(!complete)throw Error('short')
    text=complete[0]
  }
  if(!/[\p{N}\p{L}]/u.test(text))throw Error('empty')
  return text
}
const words=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]
const pair=(system,content)=>[{role:'system',content:system},{role:'user',content}]
const seedForTurn=()=>crypto.getRandomValues(new Uint32Array(1))[0]>>>2
async function draft({brief,detail='',parts,locks,aims,labels,domain='',angle,change=''}){
 const written=parts.slice(),seed=seedForTurn()
 const common={brief:clean(brief),detail:clean(detail),locks,aims,labels,domain,angle:clean(angle),change:clean(change),seed}
 for(let i=0;i<3;i++){
   if(locks[i])continue
   const has=s=>self.hasFmpDetail(s,detail)
   const p=decide(2,{...common,slot:i,parts:written.map(clean),contains:written.map(has),original:clean(parts[i])})
   const bare=v=>p.needed&&words(v).join('')===words(common.detail).join('')
   const generate=(prompt,offset)=>write(pair(p.system,prompt),i,seed+i+offset)
   notify('part',{i})
   let text=await generate(p.prompt,0)
   const verdict=decide(3,{slot:i,domain,detail,brief:common.brief,needed:p.needed,found:has(text),
     bare:bare(text),words:words(text),text:text.toLowerCase(),subject:brief.toLowerCase().match(/[a-z]{4,}/g)||[],
     earlier:written.filter((v,j)=>v&&(j<=i||locks[j])).map(words)})
   if(verdict.retry){
     notify('retry',{i,missing:verdict.missing})
     const alternative=await generate(p.retry+verdict.extra,1000)
     if(!bare(alternative)&&(!p.needed||verdict.missing||has(alternative)))text=alternative
     if(bare(text)){
       text=await generate(p.recovery,2000)
       if(bare(text))throw Error('short')
     }
   }
   written[i]=text
   notify('written',{i,text})
 }
 notify('complete',{parts:written})
}
async function compareIdeas(brief){
 const seed=seedForTurn(),cells=[],lines=[]
 const split=brief.split(/(?:\s+v(?:ersu)?s\.?\s+|\n+|\bidea b:\s*)/i).map(s=>s.trim().replace(/^idea a:\s*/i,'')).filter(Boolean)
 const valid=s=>s&&s.length<=300&&/[\p{N}\p{L}]/u.test(s)
 for(let index=0;index<2;index++){
   const input={index,subject:clean(split.length===2?split[index]:brief)}
   const first=decide(4,input)
   const ask=async (p,i=0)=>{
     try{return await write(pair(p.system,p.jobs[i]),null,seed+p.offset+i)}
     catch(e){if(['empty','short','length'].includes(e.message))return '';throw e}
   }
   notify('reply',{text:lines.concat(first.caption+' · Sketching the scene…').join('\n\n')})
   const shots=await ask(first)
   const p=decide(4,{...input,stage:'repair',shots,parts:shots.split(/(?<=[.!?。！？])\s+|[|;]/u).map(s=>s.trim()).filter(valid)})
   for(let j=0;j<p.jobs.length;j++)p.parts[p.jobs.length===1?1:j*2]=await ask(p,j)
   if(!p.parts.every(valid))return notify('answered',{text:'',cut:false})
   cells.push(...p.parts)
   lines.push(first.caption+' · '+p.parts.join(' → '))
 }
 notify('answered',{text:lines.join('\n\n'),cells,cut:false})
}
async function answer({question,context='',turns=[],buildPair}){
 if(buildPair)return compareIdeas(question)
 const input={context,turns,question:question.replace(/<\|[^|]{0,50}\|>/g,' ').trim()}
 let messages
 for(let drop=0;drop<=turns.length;drop+=2){
   messages=decide(1,{...input,drop})
   if(!messages.length)throw Error('runtime')
   if((await engine.tokenize(messages.map(x=>x.content).join('\n'))).length<1610)break
   if(drop===turns.length){notify('long-question');return}
 }
 let text='',cut=false
 await engine.createChatCompletion({messages,max_tokens:260,temperature:.47,top_p:.9,top_k:45,penalty_repeat:1.09,
   seed:seedForTurn(),stream:true,onData:c=>{
    const piece=c.choices?.[0]
    if(piece?.finish_reason==='length')cut=true
    if(piece?.delta?.content){text+=piece.delta.content;notify('reply',{text})}
 }})
 const times=text.match(/\b(?:[01]?\d|2[0-3]):[0-5]\d(?:\s*[ap]\.?m\b)?|\b(?:1[0-2]|0?[1-9])\s*[ap]\.?m\b/gi)
 const dates=text.match(/\b(?:\d{4}[-/]\d\d?[-/]\d\d?|\d\d?[/-]\d\d?[/-]\d{2,4}|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)\b/gi)
 if(times||dates)text=decide(5,{instructions:[...turns.filter(t=>t.role==='user').map(t=>t.content),question],answer:text,times:times||[],dates:dates||[]})
 notify('answered',{text:text.trim(),cut})
}
self.onmessage=async event=>{
 if(hadError)return
 try{
   if(event.data.type==='load')await load(event.data.size)
   if(event.data.type==='ask')await answer(event.data)
   if(event.data.type==='draft')await draft(event.data)
 }catch(e){
   hadError=true
   const why=['integrity','short','length','empty'].includes(e.message)?e.message:engine?'runtime':'network'
   notify('failed',{why})
 }
}
