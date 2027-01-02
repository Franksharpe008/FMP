// Generated from tools/motion/*.blood and the browser Canvas binding. Frank Sharpe · MIT.
(()=>{
 'use strict'
 if(!window.WebAssembly)return
 const binary=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const instance=data=>new WebAssembly.Instance(new WebAssembly.Module(data)).exports
 let core
 try{
   core=instance(binary('__BLOOD_MODULE__'))
   core.__wasm_call_ctors?.()
 }catch{return}
 function buffer(size){
   const p=core.blood_alloc(size*8,16)>>>0
   if(!p)throw Error('Animation buffer unavailable')
   return {p,size,view:()=>new Float64Array(core.memory.buffer,p,size)}
 }
 const frames=buffer(core.frame_size())
 Object.defineProperty(window,'fmpMotion',{value:Object.freeze({core,buffer,footer})})
 const dialog=document.getElementById('first-light'),canvas=dialog.querySelector('canvas')
 const ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)')
 if(!ctx||!dialog.showModal)return
 const title=dialog.querySelectorAll('.opening-title span')
 const ink=['#f3450f','#ff9040','#b52c0b','#ffce8c','#f45120']
 let w,h,frame,timer,start
 // The original Blood frame clock owns the timing. Audio starts on a visitor gesture only.
 const audio=document.getElementById('first-light-audio')
 const toggle=document.getElementById('intro-sound')
 let soundRequest=0
 function soundState(enabled){
   toggle.setAttribute('aria-pressed',String(enabled))
   toggle.querySelector('span').textContent=enabled?'Sound on':'Sound off'
 }
 function quiet(){
   ++soundRequest
   audio.pause()
   soundState(false)
 }
 function listen(){
   if(!dialog.open||motion.matches||document.hidden)return
   const request=++soundRequest
   soundState(true)
   function align(){
     if(request!==soundRequest||!dialog.open)return
     const elapsed=Math.max(0,(performance.now()-start)/1000)
     if(elapsed>=3.30){quiet();return}
     if(Math.abs(audio.currentTime-elapsed)>.045)audio.currentTime=elapsed
   }
   try{
     audio.currentTime=0
     const started=audio.play()
     started.then(align).catch(()=>{if(request===soundRequest)quiet()})
   }catch{quiet()}
 }
 toggle.onclick=()=>{if(toggle.getAttribute('aria-pressed')==='true')quiet();else listen()}
 audio.addEventListener('error',quiet)
 audio.addEventListener('ended',quiet)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet()})
 dialog.addEventListener('close',()=>{if(!dialog.open)quiet()})
 function measure(){
   const d=Math.min(window.devicePixelRatio||1,1.6)
   w=dialog.clientWidth;h=dialog.clientHeight
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
   ctx.setTransform(d,0,0,d,0,0)
 }
 function draw(now){
   const n=core.first_light(w,h,Math.max(0,now-start)/1000,frames.p,frames.size)
   if(n<1){close();return}
   paint(ctx,w,h,n)
   if(dialog.open&&!motion.matches)frame=requestAnimationFrame(draw)
 }
 function footer(context,width,height,seconds){
   const n=core.footer_light(width,height,seconds,frames.p,frames.size)
   if(n>0)paint(context,width,height,n)
   return n>0
 }
 function paint(ctx,w,h,n){
   ctx.globalAlpha=1
   ctx.globalCompositeOperation='source-over'
   const a=frames.view()
   let i=0
   const poly=count=>{
     ctx.beginPath()
     ctx.moveTo(a[i++],a[i++])
     for(let j=1;j<count;j++)ctx.lineTo(a[i++],a[i++])
   }
   const gradient=()=>ctx.createLinearGradient(a[i++],a[i++],a[i++],a[i++])
   while(i<n){
     const op=a[i++]
     if(op===0)break
     if(op===1){
       const x=a[i++],y=a[i++],r=a[i++]
       ctx.fillStyle='#090c0f';ctx.fillRect(0,0,w,h)
       const glow=ctx.createRadialGradient(x,y,0,x,y,r)
       glow.addColorStop(0,'rgba(243,69,15,'+a[i++]+')')
       glow.addColorStop(.48,'#49170b33');glow.addColorStop(1,'#0000')
       ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
       ctx.globalCompositeOperation='lighter'
     }else if(op===2){
       ctx.strokeStyle=ink[a[i++]];ctx.lineWidth=a[i++];ctx.globalAlpha=a[i++]
       poly(a[i++]);ctx.stroke()
     }else if(op===3||op===4){
       ctx.globalCompositeOperation='source-over'
       ctx.globalAlpha=a[i++];poly(4);ctx.closePath()
       if(op===3){ctx.strokeStyle='#ff4b11';ctx.stroke();continue}
       const fill=gradient()
       fill.addColorStop(0,'#ec3610');fill.addColorStop(.68,'#ff5719');fill.addColorStop(1,'#ff8b4a')
       ctx.globalAlpha=1;ctx.fillStyle=fill;ctx.fill()
       ctx.save();ctx.clip()
       const sheen=gradient()
       sheen.addColorStop(0,'#ffffff00');sheen.addColorStop(.54,'#fff5bbcc');sheen.addColorStop(1,'#ffffff00')
       ctx.fillStyle=sheen;ctx.fillRect(a[i++],a[i++],a[i++],a[i++]);ctx.restore()
     }else if(op===5){
       const style=title[a[i++]].style
       style.opacity=a[i++]
       style.transform='translateY('+a[i++]+'%) skewX('+a[i++]+'deg)'
     }else if(op===6){
       dialog.style.clipPath='polygon(0% 0%,100% 0%,100% '+a[i++]+'%,0 '+a[i++]+'%)'
     }else{close();return}
   }
 }
 function close(){
   quiet()
   cancelAnimationFrame(frame);clearTimeout(timer)
   removeEventListener('resize',measure)
   if(dialog.open)dialog.close()
   canvas.width=canvas.height=1
 }
 function play(withSound=false){
   if(dialog.open)return
   toggle.hidden=motion.matches||!audio.canPlayType('audio/mpeg')
   dialog.style.clipPath="";dialog.showModal();measure();addEventListener('resize',measure)
   if(motion.matches){start=performance.now()-2200;draw(start+2200);return}
   start=performance.now()
   if(withSound&&!toggle.hidden)listen()
   timer=setTimeout(close,3350)
   for(const span of title)span.style.opacity=0
   frame=requestAnimationFrame(draw)
 }
 dialog.addEventListener('cancel',close)
 dialog.querySelector('button[autofocus]').onclick=close
 motion.addEventListener('change',close)
 addEventListener('hashchange',close)
 addEventListener('pagehide',close)
 addEventListener('DOMContentLoaded',()=>{
   const b=document.getElementById('replay')
   const replayLabel=()=>{b.textContent=motion.matches||!audio.canPlayType('audio/mpeg')?'Replay intro':'Replay with sound'}
   replayLabel()
   motion.addEventListener('change',replayLabel)
   b.hidden=false;b.onclick=()=>play(true)
 })
 if(location.hash||motion.matches||document.hidden)return
 try{
   if(sessionStorage.getItem('fmp.opening'))return
   sessionStorage.setItem('fmp.opening','1')
 }catch{}
 play()
})()
