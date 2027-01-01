// First Motion Protocol · Frank Sharpe · MIT
// Animate only empty, visible fields. Never write into a visitor's value.
(()=>{
 'use strict'
 if(!window.IntersectionObserver||!window.fmpMotion)return
 const {core,buffer}=window.fmpMotion
 const $=id=>document.getElementById(id)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const {fields,follow}=window.fmpIdeas.bank
 const prompts=Object.fromEntries(fields.map(f=>[f.id,f.phrases]))
 const states=new Map(),visible=new Set()
 let timer=0
 const frames=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
     if(isIntersecting)visible.add(target)
     else{visible.delete(target);restore(target)}
   }
   schedule()
 })
 function restore(field){
   const s=states.get(field)
   if(s.shown===field.placeholder)field.placeholder=s.base
   else s.base=field.placeholder
   s.shown=s.base;s.next=0
 }
 function schedule(){
   clearTimeout(timer)
   if(document.hidden||reduced.matches||!visible.size)return
   timer=setTimeout(tick,60)
 }
 function tick(){
   const now=performance.now(),chat=$('guide').open
   for(const f of visible){
     const s=states.get(f)
     if(f.disabled||f.readOnly||f.value||s.composing||chat!==(f.id==='question')||$('first-light').open){
       if(s.next)restore(f)
       continue
     }
     if(s.shown!==f.placeholder)restore(f)
     const contextual=f.closest('.aid-panel')
     const followUp=(f.id==='question'&&!$('desk').classList.contains('empty'))||
       (contextual&&(!contextual.querySelector('.aid-reply').hidden||contextual.querySelector('.aid-bind button:nth-child(2)[aria-pressed=true]')))
     const list=followUp?follow:prompts[f.id]
     const reset=!s.next||s.list!==list
     if(reset&&s.next)restore(f)
     if(!reset&&now<s.next)continue
     s.list=list
     const state=s.motion.view()
     if(reset)state[2]=s.shown.length
     const fixed=f.id==='expected'||f.id==='returned'?s.base.indexOf('\n')+1:0
     const action=core.hint_step(s.motion.p,4,now,s.delay,+reset,list.length,fixed,list[state[0]]?.length??0)
     s.next=state[3]
     if(action<1)continue
     s.shown=(action===1?s.shown:list[state[0]]).slice(0,state[2])
     f.placeholder=s.shown
   }
   schedule()
 }
 for(const [id,list] of Object.entries(prompts)){
   const f=$(id)
   if(!f)continue
   if(!f.placeholder)f.placeholder=list[0]
   const s={motion:buffer(4),base:f.placeholder,shown:f.placeholder,next:0,delay:(states.size*431)%1580}
   states.set(f,s)
   f.addEventListener('compositionstart',()=>{s.composing=true;restore(f)})
   f.addEventListener('compositionend',()=>{s.composing=false})
   f.addEventListener('input',()=>restore(f))
   frames.observe(f)
 }
 reduced.addEventListener('change',()=>{visible.forEach(restore);schedule()})
 document.addEventListener('visibilitychange',schedule)
 const arrival=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting&&!reduced.matches)entry.target.classList.add('arriving')
   else if(!entry.isIntersecting)entry.target.classList.remove('arriving')
 },{threshold:0.08})
 arrival.observe($('install'))
})()
