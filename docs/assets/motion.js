// First Motion Protocol · Frank Sharpe · MIT
// Animate only empty, visible fields. Never write into a visitor's value.
(()=>{
 'use strict'
 if(!window.IntersectionObserver)return
 const $=id=>document.getElementById(id)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const prompts={
   seed:['Help me turn a sketch into a short film.','How could I test a business idea with $30?','Help me plan a weekend with no car.','What can I make with an old voice note?','Turn my notes into a two-line pitch.'],
   brief:['A mural that changes when it rains','A jazz night in a neighborhood laundromat','A pop-up lunch for people on the night shift','A short story told by a missing suitcase','A garden that children can play like an instrument','A quiet launch for a very loud hot sauce'],
   request:['Write the first line of a mystery.','Pitch a mobile bike repair shop.','Design a sunrise using only sound.','Make a teaser for a midnight bakery.','Plan a workshop for young inventors.'],
   detail:['a worn brass key','the last yellow umbrella','one red paper crane','ticket number 32','the sound of a match'],
   change:['Change who discovers the secret.','Let the customer decide.','Make the first line shorter.','Keep it under $30.','Start with the ending.'],
   question:['What can I do with a spare hour?','Write a pitch for my side project.','Turn a memory into a story.','Help me compare two offers.','How do I get started with FMP?'],
   'ask-ideas':['Adapt this for my town.','What could I try today?','What if I only have $20?','Make it a two-person project.'],
   'ask-studio':['A tiny film with no dialogue','A pitch for weekend classes','An invitation to a pop-up','A short story set on a bus'],
   'ask-angles':['A cafe for night owls','An app for lost recipes','A film about a paper boat','A neighborhood radio show','A story with no villain'],
   'ask-blood':['Two endings for a ghost story','A kite vs. a paper airplane','Two ads for a night market','A bookshop in a train station'],
   'ask-teach':['Remove duplicate names','Sort my guest list','Reverse a shot list','Trim spaces and lowercase','How do I test my own list?'],
   'ask-batch':['What does a stale run mean?','Which issue comes first?','How do I check duplicates?','What does keep mean?','Show me the two headers.'],
   'ask-install':['How do I start on a Mac?','How do I check the install?','What does the ZIP include?','Can I use my own agent?'],
   'ask-capabilities':['What can Blood check?','Can I keep a line I love?','How can I use this at work?','What can an agent remember?'],
   'ask-support':['How can I give feedback?','Help me report a bug.','What should I keep private?','Can I contribute a test?'],
   fresh:['Sky|Sky|Ocean','Blue|Teal|Blue','Rain|Sun|Snow','Pine|Pine|Oak'],
   expected:['id,run,value,keep\n021,R1,Box 7,true','id,run,value,keep\n007,R4,Seat 9,false'],
   returned:['id,run,value\n021,R1,Box 7','id,run,value\n007,R4,Seat 2']
 }
 const follow=['Make it simpler.','Give me another option.','What would you try first?','Show me one example.','How could I test that?']
 const shots=[['An amber window','A single roller skate','One ticket on a bench'],['The light moves across the street','The wheels start to spin','The wind lifts the ticket'],['A hand flips the open sign','A cat pulls the lace','A train emerges from the paper']]
 for(let i=0;i<2;i++)for(let j=0;j<3;j++)prompts['idea-'+i+'-'+j]=shots[j].slice(i).concat(shots[j].slice(0,i))
 for(let i=0;i<5;i++){
   const a=['Blue','Pine','Rain','Cat','Moss'][i]
   prompts['case-'+i+'-0']=[a+'|'+a,a.toUpperCase()+'|'+a,' '+a+' ']
   prompts['case-'+i+'-1']=[a,a.toLowerCase(),a]
 }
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
     if(!s.next||s.list!==list){
       if(s.next)restore(f)
       s.list=list;s.i=-1;s.deleting=true;s.next=now+2100+s.delay;continue
     }
     if(now<s.next)continue
     if(s.deleting){
       const fixed=f.id==='expected'||f.id==='returned'?s.base.indexOf('\n')+1:0
       s.shown=s.shown.slice(0,Math.max(fixed,s.shown.length-3))
       if(s.shown.length===fixed){
         s.deleting=false;s.i=(s.i+1)%list.length
         s.next=now+190
       }
     }else{
       s.shown=list[s.i].slice(0,s.shown.length+1)
       if(s.shown===list[s.i]){s.deleting=true;s.next=now+2650+s.delay}
     }
     f.placeholder=s.shown
   }
   schedule()
 }
 for(const [id,list] of Object.entries(prompts)){
   const f=$(id)
   if(!f)continue
   if(!f.placeholder)f.placeholder=list[0]
   const s={base:f.placeholder,shown:f.placeholder,next:0,delay:(states.size*431)%1580}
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
