// First Motion Protocol · Frank Sharpe · MIT
// The footer remains a set of native disclosures with JavaScript disabled.
(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const section=document.getElementById('support')
 if(!section||!section.animate)return
 const artwork=section.querySelector('.join-art')
 const sweep=artwork.querySelector('.join-streak')
 const shine=()=>{
   if(reduce.matches)return
   sweep.getAnimations().forEach(a=>a.cancel())
   sweep.animate([{transform:'translateX(-180%) skewX(-20deg)'},{transform:'translateX(440%) skewX(-20deg)'}],{duration:890,easing:'ease-in-out'})
 }
 const seen=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){
     seen.disconnect()
     shine()
   }
 },{threshold:.55})
 seen.observe(artwork)
 artwork.addEventListener('pointerenter',shine)
 artwork.addEventListener('focus',shine)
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
