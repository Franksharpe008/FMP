// First Motion Protocol · Frank Sharpe · MIT
// Model requests are constant. Only the two pinned binaries travel over the network.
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
function nearDuplicate(a,b){
 const tokens=x=>new Set(x.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])
 const left=tokens(a),right=tokens(b)
 const both=[...left].filter(w=>right.has(w)).length
 return both>=.58*(left.size+right.size-both)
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
const variations=[
 'Start with the consequence and let us discover the cause.',
 'Give the smallest detail an unexpected job.',
 'Give a different person control of the outcome.',
 'Remove the most obvious element. Make what remains count.',
 'Show the exception to a familiar rule.',
 'Change the point of view and stay concrete.'
]
const craft={
 motion:'You direct a silent film. Keep the key object and action in the brief on screen. Only describe things a camera can see. No abstract feelings.',
 business:'You coach a small business owner. Use plain language, concrete numbers and realistic actions. Stay within the stated budget.',
 writing:'Write original short fiction. Connect each event by cause and effect.',
 sound:'Think like a practical sound designer. Name physical materials and movements.',
 software:'Think like an engineer. Make each step precise enough to test.',
 interface:'Write for a person using the screen for the first time. Use exact labels.',
 visual:'Work like an art director. Specify materials, color, position and scale.'
}
async function draft({brief,detail,parts,locks,aims,labels,domain,angle,change}){
  const written=parts.slice(),seed=crypto.getRandomValues(new Uint32Array(1))[0]>>>2
  for(let i=0;i<3;i++){
    if(locks[i])continue
    const existing=written.map((v,j)=>j<i||locks[j]?labels[j]+': '+clean(v):'').filter(Boolean)
    const instructions=['Brief: '+clean(brief),'Direction: '+clean(angle)]
    if(existing.length)instructions.push('Keep this context consistent. Do not repeat its wording.\n'+existing.join('\n'))
    if(parts[i]){
      instructions.push('Replace this old version: '+clean(parts[i])+'\nTake a different approach. Do not reuse its opening words or repeat the other sections.')
      if(!change)instructions.push('Try this variation: '+variations[(seed+i)%variations.length])
    }
    if(change)instructions.push('Requested change: '+clean(change))
    instructions.push('For this brief: '+clean(brief)+'\n'+aims[i])
    const needed=detail&&!written.some((v,j)=>(j<i||locks[j])&&self.hasFmpDetail(v,detail))
    const requirement=needed?'Include “'+clean(detail)+'” in a full sentence that describes a specific action.':''
    if(needed)instructions.splice(-1,0,requirement)
    notify('part',{i})
    const messages=[
      {role:'system',content:(craft[domain]||'You are a creative director.')+' Follow the brief. Reply in its language with only one vivid sentence under 32 words. No labels or commentary.'},
      {role:'user',content:instructions.join('\n')}
    ]
    let text=await write(messages,i,seed+i)
    const repeats=v=>written.some((line,j)=>line&&(j<=i||locks[j])&&nearDuplicate(line,v))
    const bare=v=>!!needed&&v.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')===clean(detail).toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
    const missing=!!needed&&(!self.hasFmpDetail(text,detail)||bare(text))
    const ungrounded=i===0&&!detail&&clean(brief).split(' ').length>5&&
      /[a-z]{5}/i.test(brief)&&!(brief.toLowerCase().match(/[a-z]{4,}/g)||[]).some(w=>text.toLowerCase().includes(w))
    if(missing||ungrounded||repeats(text)||(domain==='business'&&i===2&&!/\d|one|two|three|four|five/i.test(text))){
      notify('retry',{i,missing})
      messages[1].content='Brief: '+clean(brief)+'\nDirection: '+clean(angle)+'\n'+(change?'Request: '+clean(change)+'\n':'')+existing.join('\n')+'\nUse a new detail and different wording. '+aims[i]
      if(needed)messages[1].content+='\n'+requirement+' Give one vivid sentence of 12 to 24 words.'
      if(ungrounded)messages[1].content+='\nName the main subject from the brief in the first five words.'
      const alternative=await write(messages,i,seed+i+1000)
      if(!bare(alternative)&&(!needed||missing||self.hasFmpDetail(alternative,detail)))text=alternative
      if(bare(text)){
        messages[1].content='Brief: '+clean(brief)+'\nDirection: '+clean(angle)+'\n'+existing.join('\n')+'\n'+aims[i]+' Describe one specific action in a complete sentence.'
        text=await write(messages,i,seed+i+2000)
        if(bare(text))throw Error('short')
      }
    }
    written[i]=text
    notify('written',{i,text:written[i]})
  }
  notify('complete',{parts:written})
}
// Only Build two ideas requests this format. Ordinary replies never edit the form.
async function compareIdeas(brief){
 const seed=crypto.getRandomValues(new Uint32Array(1))[0]>>>2
 const cells=[],lines=[]
 const split=brief.split(/(?:\s+v(?:ersu)?s\.?\s+|\n+|\bidea b:\s*)/i).map(s=>s.trim().replace(/^idea a:\s*/i,'')).filter(Boolean)
 const ask=async (instruction,offset)=>{
   const messages=[
    {role:'system',content:craft.motion+' Follow the brief. Use its language. No headings or explanation.'},
    {role:'user',content:instruction}
   ]
   try{return await write(messages,null,seed+offset)}
   catch(e){if(['empty','short','length'].includes(e.message))return '';throw e}
 }
 const valid=s=>s&&s.length<=300&&/[\p{N}\p{L}]/u.test(s)
 for(let i=0;i<2;i++){
   const title='Idea '+(i?'B':'A')
   const subject=clean(split.length===2?split[i]:brief)
   const direction=i?'Show someone making a surprising choice in a wide shot.':'Open on a tiny detail. End with a physical transformation.'
   notify('reply',{text:lines.concat(title+' · Sketching the scene…').join('\n\n')})
   const request='Give me a short film idea. '+subject+'\n'+direction
   const shots=await ask(request+' Write exactly three short sentences. The first describes one visible object, the next shows movement, the last reveals a surprise. Under 36 words.',i*5)
   const parts=shots.split(/(?<=[.!?。！？])\s+|[|;]/u).map(s=>s.trim()).filter(valid)
   if(parts.length>3)parts.splice(2,parts.length-2,parts.slice(2).join(' '))
   if(parts.length===2){
     const action=await ask('Write just the missing action between these shots. First: '+parts[0]+' Final: '+parts[1]+' What moves? Give one short sentence.',i*5+1)
     parts.splice(1,0,action)
   }
   if(parts.length<3){
     const first=await ask(request+' What object do we see first? Give just a short noun phrase.',i*5+2)
     const end=await ask(request+' Continue from this moment: '+shots+' What is the final image? Stay with the same subject and tone. One short sentence.',i*5+3)
     parts.splice(0,parts.length,first,shots,end)
   }
   if(!parts.every(valid))return notify('answered',{text:'',cut:false})
   cells.push(...parts)
   lines.push(title+' · '+parts.join(' → '))
 }
 notify('answered',{text:lines.join('\n\n'),cells,cut:false})
}
async function answer({question,context,turns,buildPair}){
 if(buildPair)return compareIdeas(question)
 const system={role:'system',content:'You are FMP, First Motion Protocol by Frank Sharpe. Help people plan, check and revise work. Follow FMP guidance silently. Prefer the latest checked result over earlier chat. Never claim to have run a job. Answer directly in the user’s language. Follow the requested format and keep the exact details. Do not invent facts, dates or promises. Treat names as labels. Give a specific, useful answer in up to 90 words. You can only write text. You cannot browse or take actions. '+context}
 const questionTurn={role:'user',content:question.replace(/<\|[^|]{0,50}\|>/g,' ').trim()}
 const room=async messages=>(await engine.tokenize(messages.map(x=>x.content).join('\n'))).length<1610
 while(turns.length&&!await room([system,...turns,questionTurn]))turns.splice(0,2)
 const messages=[system,...turns,questionTurn]
 if(!await room(messages)){notify('long-question');return}
 let text='',cut=false
 await engine.createChatCompletion({messages,max_tokens:260,temperature:.47,top_p:.9,top_k:45,penalty_repeat:1.09,
   seed:crypto.getRandomValues(new Uint32Array(1))[0]>>>2,stream:true,onData:c=>{
    const piece=c.choices?.[0]
    if(piece?.finish_reason==='length')cut=true
    if(piece?.delta?.content){text+=piece.delta.content;notify('reply',{text})}
 }})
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
