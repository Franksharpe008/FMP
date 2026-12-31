// First Motion Protocol · Frank Sharpe · MIT
// On-device recognition. Runtime and data licenses are in voice-license.txt.
// Only these three immutable files are requested. No audio or text leaves this worker over the network.
'use strict'
const root='https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/'
const assets=[
 ['web/tinyasr.wasm',885977,'feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7'],
 ['models/silero_vad.onnx.gz',1936861,'4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13'],
 ['models/en-ru-uk.tzf.gz',33400935,'5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53']
]
const total=assets.reduce((sum,file)=>sum+file[1],0)
const progress=[0,0,0]
let previous=-1
function update(i,n){
 progress[i]=n
 const pct=Math.min(99,Math.floor(100*progress.reduce((a,b)=>a+b)/total))
 if(previous!==pct){postMessage({phase:'loading',pct});previous=pct}
}
async function matches(bytes,hash){
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===hash
}
async function fetchPart(cache,i){
 const [path,size,hash]=assets[i],url=root+path
 let data
 try{
   const hit=await cache?.match(url)
   if(hit){
     const value=await hit.arrayBuffer()
     if(value.byteLength===size&&await matches(value,hash))data=value
     else await cache.delete(url)
   }
 }catch{}
 if(!data){
   const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
   if(!res.ok)throw Error('network')
   const stream=res.body.getReader(),bytes=new Uint8Array(size)
   let pos=0
   for(;;){
     const {value,done}=await stream.read()
     if(done)break
     bytes.set(value,pos);pos+=value.byteLength;update(i,pos)
   }
   if(pos!==size||!await matches(bytes,hash))throw Error('integrity')
   data=bytes.buffer
   try{await cache?.put(url,new Response(data))}catch{}
 }
 update(i,size)
 if(!path.endsWith('.gz'))return data
 return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
let engine,model,handle=0,committed=[],last='',id
const decoder=new TextDecoder()
function alloc(data){
 const p=engine.tinyasr_alloc(data.byteLength)
 new Uint8Array(engine.memory.buffer,p,data.byteLength).set(new Uint8Array(data))
 return p
}
async function warm(){
 let cache
 try{cache=await caches.open('fmp-voice-v1')}catch{}
 const [binary,vad,weights]=await Promise.all(assets.map((_,i)=>fetchPart(cache,i)))
 const {instance}=await WebAssembly.instantiate(binary,{env:{now:()=>performance.now()/1000}})
 engine=instance.exports
 const w=alloc(weights),v=alloc(vad),error=engine.tinyasr_alloc(256)
 model=engine.tinyasr_load(w,weights.byteLength,v,vad.byteLength,error,256)
 engine.tinyasr_dealloc(w,weights.byteLength)
 engine.tinyasr_dealloc(v,vad.byteLength)
 engine.tinyasr_dealloc(error,256)
 if(!model)throw Error('load')
 postMessage({phase:'ready'})
}
function report(ptr,final=false){
 let partial=[]
 if(ptr){
   const memory=new Uint8Array(engine.memory.buffer)
   const end=memory.indexOf(0,ptr)
   if(end<0)throw Error('recognition')
   const events=JSON.parse(decoder.decode(memory.subarray(ptr,end)))
   if(!events.length&&!final)return
   for(const event of events){
     if(event.type==='partial')partial=[...event.open,...event.tail]
     else if(event.type==='commit'){committed.push(...event.words);partial=[]}
     else if(event.type==='replace'){committed=event.words;partial=[]}
   }
 }
 const words=final?committed:committed.concat(partial)
 const text=words.map(w=>(w.join?'':' ')+w.text).join('').trim()
 if(!text&&!final)return
 if(final||text!==last)postMessage({id,phase:final?'done':'draft',text})
 last=text
}
function release(){
 if(handle)engine.tinyasr_session_free(handle)
 handle=0;committed=[];last=''
}
let queue=warm().catch(()=>postMessage({phase:'error'}))
self.onmessage=({data:m})=>{
 queue=queue.then(()=>{
   if(m.type==='start'){
     release();id=m.id
     const lang=alloc(new Uint8Array([101,110,0])),error=engine.tinyasr_alloc(256)
     handle=engine.tinyasr_session_new(model,lang,engine.tinyasr_clock(),1,0,error,256)
     engine.tinyasr_dealloc(lang,3);engine.tinyasr_dealloc(error,256)
     if(!handle)throw Error('session')
   }else if(m.id===id&&handle){
     if(m.type==='audio'){
       const ptr=alloc(m.samples.buffer)
       try{report(engine.tinyasr_session_push(handle,ptr,m.samples.length))}
       finally{engine.tinyasr_dealloc(ptr,m.samples.byteLength)}
     }else if(m.type==='finish'){
       report(engine.tinyasr_session_finish(handle),true);release()
     }else if(m.type==='cancel')release()
   }
 }).catch(()=>postMessage({phase:'error'}))
}
