// First Motion Protocol · Frank Sharpe · MIT
// Speech files can warm up automatically. Only the microphone button requests a stream.
(()=>{
'use strict'
const url=new URL('.',document.currentScript.src)
let worker,loadLimit,ready=false,percent=0,active=null,serial=0
const fields=[]
const capable=()=>window.isSecureContext&&navigator.mediaDevices?.getUserMedia&&window.AudioWorkletNode&&window.AudioContext&&window.DecompressionStream&&window.Worker
function label(b,text){b.setAttribute('aria-label',text);b.title=text}
function paint(){
 for(const f of fields){
   const on=active?.field===f
   f.mic.setAttribute('aria-pressed',String(on))
   f.mic.dataset.state=on?active.phase:ready?'ready':worker?'loading':'idle'
   label(f.mic,on?(active.phase==='listen'?'Stop dictation':'Cancel dictation'):'Speak'+(worker&&!ready?' · Loading voice '+percent+'%':''))
   f.cancel.hidden=!on
 }
 if(!active)return
 const {field,phase}=active
 const time=Math.max(0,45-Math.floor((Date.now()-active.start)/1000))
 const status=phase==='listen'?'Listening · '+time+'s · Send now or stop to edit':phase==='wait'?'Allow microphone access to speak':active.submit?'Finishing your message…':'Finishing…'
 field.note.textContent=status+(!ready?' · Loading voice '+percent+'%':'')
}
function shut(a){
 if(!a)return
 clearInterval(a.clock);clearTimeout(a.timer)
 a.stream?.getTracks().forEach(t=>t.stop())
 a.source?.disconnect();a.node?.disconnect()
 if(a.context&&a.context.state!=='closed')a.context.close().catch(()=>{})
 a.context=null;a.source=null;a.node=null;a.stream=null
}
function release(message='',keep=false){
 const a=active
 if(!a)return
 active=null
 shut(a)
 if(!keep)worker?.postMessage({type:'cancel',id:a.id})
 const {input,note,form}=a.field
 if(!keep)input.value=a.initial
 input.readOnly=false
 delete form.dataset.dictating
 note.textContent=message
 paint()
 if(keep){
   input.dispatchEvent(new Event('input',{bubbles:true}))
   note.textContent=message
   if(a.submit&&!message){form.requestSubmit();return}
   input.focus({preventScroll:true})
   input.setSelectionRange(input.value.length,input.value.length)
 }
}
function unload(){
 release();clearTimeout(loadLimit);worker?.terminate()
 worker=null;ready=false;percent=0;paint()
}
function failed(){
 release('Voice couldn’t load. Try the mic again or type your idea.')
 unload()
}
function warm(){
 if(worker||!capable())return
 try{
   const w=worker=new Worker(new URL('voice-worker.js?v=53',url))
   paint()
   loadLimit=setTimeout(failed,95000)
   w.onerror=()=>{if(worker===w)failed()}
   w.onmessage=({data:m})=>{
     if(w!==worker)return
     if(m.phase==='error')return failed()
     if(m.phase==='ready'){clearTimeout(loadLimit);ready=true;paint();return}
     if(m.phase==='loading'){percent=m.pct;paint();return}
     if(!active||m.id!==active.id)return
     const a=active,input=a.field.input
     const result=a.prefix+m.text,cut=result.length>input.maxLength
     if(m.text)input.value=result.slice(0,input.maxLength)
     input.scrollTop=input.scrollHeight
     if(m.phase==='done'){
       if(!m.text)return release('No speech heard. Tap the mic to try again.')
       release(cut?'Text limit reached. Check the ending before sending.':a.submit?'':'Review your words, then send.',true)
     }
   }
 }catch{failed()}
}
function finish(a){
 if(a!==active||a.phase!=='listen')return
 a.phase='finish';paint();clearInterval(a.clock)
 a.stream.getTracks().forEach(t=>t.stop())
 a.node.port.postMessage('flush')
 const drain=()=>{
   if(a!==active||a.sent)return
   a.sent=true;shut(a);worker.postMessage({type:'finish',id:a.id})
   a.timer=setTimeout(()=>{if(a===active)failed()},95000)
 }
 a.drain=drain
 a.timer=setTimeout(drain,250)
}
async function start(f){
 if(active?.field===f){
   if(active.phase==='listen')finish(active)
   else release()
   return
 }
 release()
 if(!capable()){f.note.textContent='Voice isn’t available in this browser. Type or use keyboard dictation.';return}
 if(f.input.value.length>=f.input.maxLength-1){f.note.textContent='Shorten your text to add more words.';return}
 const initial=f.input.value
 const a=active={field:f,initial,prefix:initial+(/\S$/.test(initial)?' ':''),phase:'wait',id:++serial}
 f.input.readOnly=true;f.form.dataset.dictating='true'
 warm();paint()
 if(!worker||a!==active)return
 try{
   const ctx=a.context=new AudioContext()
   const init=Promise.all([ctx.resume(),ctx.audioWorklet.addModule(new URL('voice-pcm.js?v=53',url))])
   const stream=navigator.mediaDevices.getUserMedia({audio:{channelCount:1},video:false}).then(s=>{
     if(active!==a){s.getTracks().forEach(t=>t.stop());return}
     a.stream=s
   })
   await Promise.all([init,stream])
   if(active!==a)return
   if(ctx.state!=='running'||ctx.sampleRate<16000)throw Error('input')
   const node=a.node=new AudioWorkletNode(ctx,'fmp-voice',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]})
   a.source=ctx.createMediaStreamSource(a.stream)
   worker.postMessage({type:'start',id:a.id})
   node.port.onmessage=({data})=>{
     if(a!==active||a.sent)return
     if(!data){a.drain?.();return}
     worker.postMessage({type:'audio',id:a.id,samples:data},[data.buffer])
   }
   node.onprocessorerror=()=>{if(a===active)release('The microphone stopped. Try again.')}
   a.source.connect(node).connect(ctx.destination)
   a.stream.getAudioTracks()[0].onended=()=>finish(a)
   a.phase='listen';a.start=Date.now();paint()
   a.clock=setInterval(()=>{if(Date.now()-a.start>=45000)finish(a);else paint()},500)
 }catch(e){
   if(a===active)release(e.name==='NotAllowedError'?'Microphone blocked. Allow it in site settings or type here.':'No microphone available. Check your input or type here.')
 }
}
function attach(input,before){
 const form=input.form,mic=document.createElement('button'),cancel=document.createElement('button')
 const bar=document.createElement('div'),note=document.createElement('span')
 mic.type=cancel.type='button';mic.className='voice-mic';cancel.textContent='Cancel'
 mic.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-3 0h6"/></svg>'
 bar.className='voice-note';note.setAttribute('role','status');bar.append(note,cancel)
 before.before(mic);form.append(bar)
 const f={form,input,note,cancel,mic};fields.push(f)
 mic.onclick=()=>start(f);cancel.onclick=()=>release()
 input.addEventListener('input',()=>{if(active?.field!==f)note.textContent=''})
 form.addEventListener('submit',e=>{
   if(active?.field!==f){note.textContent='';return}
   e.preventDefault();e.stopImmediatePropagation()
   // Submit once, only when the worker returns final text for this recording.
   if(active.phase==='wait'||active.submit||before.disabled)return
   active.submit=true
   if(active.phase==='listen')finish(active)
   else paint()
 },true)
 paint()
}
window.addEventListener('pagehide',()=>release())
document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&active){e.preventDefault();e.stopPropagation();release()}
},true)
document.addEventListener('click',e=>{
 if(active&&!active.field.form.contains(e.target))release()
},true)
window.FMPVoice={attach,warm,cancel:()=>release(),unload}
})()
