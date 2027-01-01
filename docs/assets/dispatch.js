// First Motion Protocol · Frank Sharpe · MIT. Blood supplies the poses.
// The browser owns focus, input devices, presentation and frame scheduling.
(()=>{
 const root=document.querySelector('#install'),art=root?.querySelector('.dispatch')
 const motion=window.fmpMotion
 if(!art||!motion?.core.dispatch_frame||!window.IntersectionObserver)return
 const state=motion.buffer(15),cta=root.querySelector('.primary')
 const preference=matchMedia('(prefers-reduced-motion: reduce)')
 const channels=['rz','rx','ry','raise','pop','extract','fanA','fanB','under','foil','heat','path']
 const units=['deg','deg','deg','%','','%','deg','deg','%','%','','']
 let visible=false,paused=false,last=0,seconds=0,frame=0,over=false,focus=false,x=0,y=0
 function render(dt){
   if(!motion.core.dispatch_frame(state.p,state.size,seconds,dt,+(over||focus),x,y))return
   const a=state.view()
   channels.forEach((key,i)=>art.style.setProperty('--'+key,a[3+i].toFixed(4)+units[i]))
 }
 function animate(now){
   if(!last||now-last>=30){
     const dt=last?(now-last)/1000:0
     last=now
     seconds+=Math.min(dt,.08)
     render(dt)
   }
   frame=requestAnimationFrame(animate)
 }
 function sync(){
   cancelAnimationFrame(frame)
   last=0
   if(!visible||document.hidden||document.querySelector('dialog[open]'))return
   if(paused||preference.matches)render(-1)
   else frame=requestAnimationFrame(animate)
 }
 for(const el of [art,cta]){
   el.addEventListener('pointerenter',e=>{over=e.pointerType!=='touch'})
   el.addEventListener('pointerleave',()=>{over=false;x=y=0})
   el.addEventListener('focus',()=>{focus=true})
   el.addEventListener('blur',()=>{focus=false})
 }
 art.addEventListener('pointermove',e=>{
   if(!over)return
   const r=art.getBoundingClientRect()
   x=2*(e.clientX-r.left)/r.width-1
   y=2*(e.clientY-r.top)/r.height-1
 })
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(art)
 window.addEventListener('fmp-motion',e=>{paused=!e.detail;sync()})
 preference.addEventListener('change',sync)
 document.addEventListener('visibilitychange',sync)
 const observer=new MutationObserver(sync)
 document.querySelectorAll('dialog').forEach(el=>observer.observe(el,{attributes:true,attributeFilter:['open']}))
})()
