// First Motion Protocol · Frank Sharpe · MIT
// Model requests are constant. The editor is local and model assets are pinned.
// Keep inference inside this worker so Stop can release a partial load or running inference.
import './detail.js'
import { Wllama } from './wllama-4.1.0.js'
let plan,engine,cache,hadError=false
const quiet=()=>{}
const logger={debug:quiet,log:quiet,warn:quiet,error:quiet}
function notify(phase,details={}){postMessage({phase,...details})}
function report(phase,data={}){
 const {saved,bytes,total,cut,text}=data
 notify(phase,{...data,...decide(14,{phase,saved,bytes,total,cut,empty:!text})})
}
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
    if(percent!==last){report('progress',{saved,percent,bytes:offset+pos,total});last=percent}
  }
  report('checking',{saved})
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
  if(pos!==asset.size||hash!==asset.sha){
    if(saved)await cache.delete(asset.url)
    throw Error('integrity')
  }
  const blob=new Blob([bytes],{type:asset===plan.model?'application/octet-stream':'application/wasm'})
  if(!saved&&cache)try{await cache.put(asset.url,new Response(blob))}catch{}
  return blob
}
async function load(size){
  await openEditor()
  plan=decide(13,size==='detail')
  const {model,main,compat}=plan
  try{cache=await caches.open('fmp-studio-v1')}catch{}
  const probe=new Wllama({default:main.url},{suppressNativeLog:true,logger})
  probe.setCompat({wasm:compat.url})
  const runtime=probe.getWorkerResources().compat?compat:main
  const total=runtime.size+model.size
  const binary=await retrieve(runtime,0,total)
  const weights=await retrieve(model,runtime.size,total)
  report('starting')
  const wasm=URL.createObjectURL(binary)
  try{
    engine=new Wllama({default:wasm},{suppressNativeLog:true,logger})
    engine.setCompat({wasm})
    await engine.loadModel([weights],plan.settings)
  }finally{URL.revokeObjectURL(wasm)}
  notify('ready')
}
// The same Blood editor serves chat, drafts and scene comparisons in this worker.
let editor
const encode=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true})
async function openEditor(){
  const asset=await fetch(new URL('./studio.wasm?v=21',import.meta.url))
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
const count=async messages=>(await engine.tokenize(messages.map(x=>x.content).join('\n'))).length
async function infer(messages,options,seed,preview){
 let text='',cut=false
 await engine.createChatCompletion({messages,...options,seed,stream:true,onData:chunk=>{
   const part=chunk.choices?.[0]
   if(part?.finish_reason==='length')cut=true
   if(part?.delta?.content){text+=part.delta.content;preview?.(text)}
 }})
 return [text,cut]
}
async function write(messages,i,seed){
  if(await count(messages)>plan.line_limit)throw Error('length')
  const [line,limit]=await infer(messages,plan.line,seed,i===null?null:text=>notify('words',{i,text:clean(text).slice(0,300)}))
  const text=decide(10,{text:clean(line),limit})
  if(text===null)throw Error('short')
  if(!/[\p{N}\p{L}]/u.test(text))throw Error('empty')
  return text
}
const words=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]
const seedForTurn=()=>crypto.getRandomValues(new Uint32Array(1))[0]>>>2
async function draft({brief,detail='',parts,steps,locks,aims,labels,domain='',angle,change='',feedback}){
 const read=text=>({text,clean:clean(text),lower:text.toLowerCase(),words:words(text),found:self.hasFmpDetail(text,detail)})
 const job={brief:clean(brief),detail:clean(detail),steps,locks,aims,labels,domain,angle:clean(angle),change:clean(change),seed:seedForTurn(),
   feedback,readings:parts.map(read),
   subject:brief.toLowerCase().match(/[a-z]{4,}/g)||[],phrase:words(clean(detail)).join('')}
 for(;;){
   const {error,events,cursor,messages,seed}=decide(15,job)
   if(error)throw Error(error)
   for(const event of events)postMessage(event)
   if(!messages.length)return
   job.cursor=cursor
   job.readings.push(read(await write(messages,cursor.accepted.length,seed)))
 }
}
async function compareIdeas(brief){
 const seed=seedForTurn(),answers=[]
 const split=brief.split(/(?:\s+v(?:ersu)?s\.?\s+|\n+|\bidea b:\s*)/i).map(s=>s.trim().replace(/^idea a:\s*/i,'')).filter(Boolean)
 const input={seed,answers,brief:clean(brief),subjects:split.map(clean)}
 for(;;){
   const step=decide(11,input)
   if(step.output)return report('answered',step.output)
   if(step.preview)notify('reply',{text:step.preview})
   let text=''
   try{text=await write(step.messages,null,step.seed)}
   catch(e){if(!['empty','short','length'].includes(e.message))throw e}
   const parts=text.split(/(?<=[.!?。！？])\s+|[|;]/u).map(s=>s.trim()).filter(s=>/[\p{N}\p{L}]/u.test(s))
   answers.push({text,parts})
 }
}
async function answer({question,context='',turns=[],buildPair,page}){
 if(buildPair)return compareIdeas(question)
 if(page)({question,context,turns}=decide(6,{...page,question}))
 const input={context,turns,original:question,question:question.replace(/<\|[^|]{0,50}\|>/g,' ').trim()}
 let step=decide(9,input)
 while(step.state==='measure')step=decide(9,{...input,drop:step.drop,tokens:await count(step.messages)})
 if(step.state==='long-question')return report('long-question')
 if(step.state!=='ready')throw Error('runtime')
 const {messages,instructions}=step
 let [text,cut]=await infer(messages,plan.reply,seedForTurn(),instructions?null:text=>notify('reply',{text}))
 if(instructions){
   text=decide(5,{instructions,answer:text})
   notify('reply',{text})
 }
 report('answered',{text:text.trim(),cut})
}
self.onmessage=async event=>{
 if(hadError)return
 try{
   if(event.data.type==='load')await load(event.data.size)
   if(event.data.type==='ask')await answer(event.data)
   if(event.data.type==='draft')await draft(event.data)
 }catch(e){
   hadError=true
   // A missing or unusable editor cannot supply its own load failure.
   let failure={why:engine?'runtime':'network'}
   try{failure=decide(14,{phase:'failed',reason:e?.message,started:!!engine})}catch{}
   notify('failed',failure)
 }
}
