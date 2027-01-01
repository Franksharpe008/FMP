// First Motion Protocol · Frank Sharpe · MIT
// The footer remains a set of native disclosures with JavaScript disabled.
(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const section=document.getElementById('support')
 if(!section)return
 function loop(){
   const canvas=document.getElementById('join-light'),button=document.getElementById('join-motion')
   const render=window.fmpMotion?.footer,ctx=canvas?.getContext('2d')
   if(!ctx||!button||!render||!window.IntersectionObserver||!window.ResizeObserver)return
   let frame=0,last=0,elapsed=0,visible=false,paused=false,w=0,h=0
   function paint(){
     if(w&&h&&render(ctx,w,h,elapsed/1000))button.hidden=canvas.hidden=false
   }
   function draw(now){
     if(!last||now-last>=32){
       if(last)elapsed+=Math.min(now-last,100)
       last=now
       paint()
     }
     frame=requestAnimationFrame(draw)
   }
   function sync(){
     cancelAnimationFrame(frame)
     last=0
     if(reduce.matches){canvas.hidden=button.hidden=true;return}
     if(!visible||document.hidden||document.getElementById('first-light').open)return
     if(paused)paint()
     else frame=requestAnimationFrame(draw)
   }
   const target=canvas.parentElement
   new ResizeObserver(()=>{
     const scale=Math.min(2,window.devicePixelRatio||1)
     w=target.clientWidth;h=target.clientHeight
     canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
     ctx.setTransform(scale,0,0,scale,0,0)
     sync()
   }).observe(target)
   new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(target)
   button.onclick=()=>{
     paused=!paused
     button.setAttribute('aria-label',paused?'Play logo animation':'Pause logo animation')
     button.querySelector('path').setAttribute('d',paused?'M6 4l13 8-13 8Z':'M8 5v14M16 5v14')
     sync()
   }
   document.addEventListener('visibilitychange',sync)
   reduce.addEventListener('change',sync)
   new MutationObserver(sync).observe(document.getElementById('first-light'),{attributes:true,attributeFilter:['open']})
 }
 loop()
 if(!section.animate)return
 const reveals=new Map()
 for(const panel of section.querySelectorAll('.questions > details')){
   const title=panel.querySelector('summary')
   const contents=document.createElement('div')
   contents.className='answer-content'
   while(title.nextSibling)contents.append(title.nextSibling)
   panel.append(contents)
   title.addEventListener('click',e=>{
     const previous=reveals.get(panel)
     if(reduce.matches||e.defaultPrevented)return
     e.preventDefault()
     const next=previous?!previous.next:!panel.open
     const height=panel.open?contents.getBoundingClientRect().height:0
     previous?.animation.cancel()
     panel.open=true
     const full=contents.scrollHeight
     const animation=contents.animate([
       {height:height+'px',opacity:full?height/full:0},
       {height:(next?full:0)+'px',opacity:next?1:0}
     ],{duration:next?310:220,easing:'cubic-bezier(.2,.76,.22,1)'})
     reveals.set(panel,{animation,next})
     animation.onfinish=()=>{
       if(reveals.get(panel)?.animation!==animation)return
       panel.open=next;reveals.delete(panel)
     }
   })
 }
 reduce.addEventListener('change',()=>{
  for(const {animation} of reveals.values())animation.finish()
 })
})()
