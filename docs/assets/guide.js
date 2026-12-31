/* First Motion Protocol · Frank Sharpe · MIT */
(()=>{
'use strict'
const $=id=>document.getElementById(id), one=s=>document.querySelector(s)
const session=window.fmpSession, chat=$('guide'), input=$('question'), thread=$('thread'), feed=$('scroll-chat')
const button=(label,action)=>{
 const b=document.createElement('button')
 b.type='button';b.textContent=label;b.onclick=action
 return b
}
const el=(tag,cls,copy='')=>{
 const e=document.createElement(tag);e.className=cls;e.textContent=copy;return e
}
const scenes=[
 ['Business','Who would buy it?','My coworkers love my hot sauce. How could I test demand with $30 before I order bottles?',
 'Label one empty bottle with a price. Ask coworkers and strangers separately to reserve one. Count reservations, then check how many turn into purchases before ordering more.','Draft a business test','studio'],
 ['Film','A five-second story','How could a silent five-second film show that a bakery only opens after midnight without showing a clock?',
 'Start on a single amber pane. Pull back as every light on the block goes out except that window. In the last beat, a hand turns the sign to OPEN.','Compare two endings','blood'],
 ['Everyday','A quick plan','I have 20 minutes before friends come over. The kitchen is a mess. Where do I start?',
 'Give the sink five minutes, the counters five and the table five. Spend the last five putting out glasses and a pitcher of water. Leave the drawers alone.','Explore this idea','angles'],
 ['Sound','A world in one room','How do I make a kitchen sound like a spaceship taking off with only objects I have at home?',
 'Start with the fridge hum. Rub a wet finger along a glass rim for the rising whine. Cut both sounds the instant a fork lifts off the counter.','Draft a sound scene','studio'],
 ['Work','A missing delivery','Two lists disagree about which orders arrived. What should I check before I call the supplier?',
 'Match order IDs first. Set duplicates aside and compare run labels before disputing quantities. The sample check finds four problems. Load the corrections and run it again.','Check sample CSVs','batch'],
 ['Writing','A personal note','Help me thank a friend who called me every morning while I was out of work. Keep it to two lines.',
 'I used to set my alarm for two minutes before your call. You gave me a reason to get up before I had somewhere to go.','Draft a note','studio']
]
$('ideas').hidden=false
one('.launch-mode').hidden=false
let index=0
function scene(i){
 index=i
 const [name,,prompt,reply,action]=scenes[i]
 ;[...$('scene-options').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 $('scene-count').textContent='0'+(i+1)+' / 0'+scenes.length
 $('scene-type').textContent=name+' · Example'
 $('scene-prompt').textContent=prompt
 $('scene-how').textContent=reply
 $('scene-tool').textContent=action+' ↗'
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  $('scene-copy').animate([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260})
}
scenes.forEach(([name],i)=>$('scene-options').append(button(name,()=>scene(i))))
scene(0)
function visit(id){
 close()
 if($(id+'-tab')){
   $(id+'-tab').click()
   $('lab').scrollIntoView()
   $(id+'-tab').focus({preventScroll:true})
 }else{location.hash=id;$(id).scrollIntoView()}
}
$('scene-tool').onclick=()=>{
 const [,,prompt,,,tool]=scenes[index]
 if(tool==='studio')return window.openFmpStudio(prompt)
 if(tool==='angles'){
   if($('brief').value.trim()&&$('brief').value!==prompt&&!confirm('Replace the text in Explore an idea?'))return
   $('brief').value=prompt;$('brief').dispatchEvent(new Event('input'))
 }
 if(tool==='batch'){
   if(($('expected').value||$('returned').value)&&!confirm('Replace the CSV inputs with the examples?'))return
   $('csv-example').click()
 }
 if(tool==='blood'){
   const changed=Array.from(document.querySelectorAll('#compare-form textarea')).some(t=>t.value!==t.defaultValue)
   if(changed&&!confirm('Replace the comparison with the bakery example?'))return
   $('compare-reset').click()
 }
 visit(tool)
 $(({angles:'brief-form',blood:'compare-form',batch:'checker'})[tool]).requestSubmit()
}
const originalDraft=$('launch-studio').onsubmit, originalSample=$('spark').onclick
let draft=false,sample=0
$('chat-mode').value=$('model-size').value
$('model-size').addEventListener('change',()=>{$('chat-mode').value=$('model-size').value})
$('chat-mode').onchange=()=>{
 const pick=$('chat-mode'),old=$('model-size')
 if(pick.value==='detail'&&!confirm('Detailed uses about 745 MB on first use and can be slower. Switch chat and drafts to Detailed?')){
  pick.value=old.value;return
 }
 old.value=pick.value;old.dispatchEvent(new Event('change'))
}
function mode(on){
 draft=on
 $('quick-ask').setAttribute('aria-pressed',String(!on))
 $('quick-draft').setAttribute('aria-pressed',String(on))
 const text=on?'Describe the draft you want to make…':'What can I help you figure out?'
 one('label[for="seed"]').textContent=$('seed').placeholder=text
 one('#launch-studio [type=submit]').firstChild.textContent=on?'Make a draft ':'Ask FMP '
 $('seed').focus({preventScroll:true})
}
$('quick-ask').onclick=()=>mode(false)
$('quick-draft').onclick=()=>mode(true)
$('spark').onclick=()=>{
 if(draft)return originalSample()
 $('seed').value=scenes[sample++%scenes.length][2];$('seed').focus()
}
$('launch-studio').onsubmit=e=>{
 e.preventDefault()
 if(draft)return originalDraft(e)
 launch($('seed').value.trim())
}
$('scene-try').onclick=()=>launch(scenes[index][2])
const facts='FMP is First Motion Protocol by Frank Sharpe. This is the on-device chat example. The full skill works with the visitor’s agent.'
const cases={
 studio:['Refine the brief','The draft editor writes three sections. Lock any you want to keep exactly.','Help me sharpen my brief while keeping its original intent.','request'],
 angles:['Explore another direction','FMP offers three creative directions for your idea.','Give me a surprising alternative that keeps the original purpose.','brief'],
 blood:['Rethink the reveal','Blood checks for matching words in two or more of three fields. Similar structure can hide behind new wording.','What could I change about the timing or cause of the second reveal?','compare-result'],
 teach:['Explain the method','FMP uses three before-and-after examples to find a rule, then checks two more.','How could I test this rule with one more example?','program'],
 batch:['Understand a mismatch','FMP checks IDs, duplicates, run labels and values. Your CSV rows stay out of this chat.','What should I check first if two deliveries disagree?','csv-msg'],
 capabilities:['Discover FMP','The Blood engine can flag repeated creative choices and stale handoffs. The full skill can carry verified work between sessions.','How would FMP help me move a project between agents?'],
 install:['Get started','The ZIP contains the skill, Blood engine, source and tests. The install section has the exact steps. Mac and Linux have been tested. Windows testing is pending.','What can the installed skill do that this browser example can’t?']
}
function offer(key){
 const [title,info,example,id]=cases[key]
 const raw=id?($(id).value??$(id).textContent).trim():''
 const detail=key==='blood'?['A','B'].map((name,i)=>'Idea '+name+' — '+[0,1,2].map(j=>$('idea-'+i+'-'+j).value.slice(0,70)).join(', ')).join(' / '):''
 const detailText=[raw.slice(0,275),detail].filter(Boolean).join(' · ')
 const question=(!id||detailText)?example:'How do I get started with this tool?'
 launch('',{title,info,question,detail:detailText})
}
Object.entries(cases).forEach(([key,[title]])=>{
 const b=button('Ask FMP',()=>offer(key))
 b.append(el('span','',title+' ↗'));b.className='tool-aid'
 const target=key==='install'?one('.install>div'):key==='capabilities'?one('#capabilities .questions'):$(key)
 if(key==='install'||key==='capabilities')target.append(b)
 else target.prepend(b)
})

// A tab holds the conversations. Nothing in the transcript is placed in a URL or in storage.
const fresh=ctx=>({ctx,pairs:[],pending:'',draft:''})
let current=fresh(),chats=[],running=null,returnHash='',priorFocus=null
const scroll=()=>{feed.scrollTop=feed.scrollHeight}
function rail(open){
 $('rail').classList.toggle('shown',open)
 $('rail-open').setAttribute('aria-expanded',String(open))
 $('rail-cover').hidden=!open
}
$('rail-open').onclick=()=>rail(!$('rail').classList.contains('shown'))
$('rail-cover').onclick=()=>rail(false)
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>visit(b.dataset.view))
one('#rail a').onclick=e=>{e.preventDefault();visit('install')}
function show(){
 if(!chat.open){
   priorFocus=document.activeElement
   returnHash=location.hash==='#chat'?'':location.hash
   if(location.hash!=='#chat')history.replaceState(history.state,'','#chat')
   chat.showModal()
   window.dispatchEvent(new Event('fmp-visibility'))
   $('assistant-open').setAttribute('aria-expanded','true')
 }
 rail(false);scroll()
 if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true})
}
function close(){
 if(!chat.open)return
 rail(false);chat.close();window.dispatchEvent(new Event('fmp-visibility'))
 if(location.hash==='#chat')history.replaceState(history.state,'',location.pathname+location.search+returnHash)
 $('assistant-open').setAttribute('aria-expanded','false')
 priorFocus?.focus({preventScroll:true})
}
chat.oncancel=e=>{e.preventDefault();if(!$('rail-cover').hidden)rail(false);else close()}
$('dismiss').onclick=close
$('assistant-open').onclick=show
one('#links a[href="#chat"]').onclick=e=>{e.preventDefault();show()}
window.addEventListener('hashchange',()=>{if(location.hash==='#chat')show();else close()})
function recent(){
 $('recent-list').replaceChildren()
 if(!chats.length)$('recent-list').append(el('p','','Chats clear on reload.'))
 for(const item of chats){
   const title=item.pairs[0]?.prompt||item.pending||item.ctx?.title||item.draft||'New chat'
   const btn=button(title,()=>{switchTo(item);show()})
   btn.title=title;btn.setAttribute('aria-current',String(item===current))
   $('recent-list').append(btn)
 }
}
// Only compare literal details with earlier user text. A suggestion is still a suggestion.
function checkDetails(text,source){
 const key=s=>s.toLowerCase().replace(/\s/g,'')
 const items=text.match(/\b(?:[01]?\d|2[0-3]):[0-5]\d(?:\s*[ap]\.?m\.?)?|\b(?:1[0-2]|0?[1-9])\s*[ap]\.?m\b|[$£€]\s?\d+(?:[.,]\d+)?/gi)||[]
 const typed=key(source)
 const extra=[...new Set(items.filter(s=>!typed.includes(key(s))))]
 return extra.length?'Suggested details to verify before use · '+extra.slice(0,3).join(', '):''
}
function actions(row,pair){
 const a=el('div','reply-actions')
 const copy=button('Copy',async()=>{
   try{await navigator.clipboard.writeText(pair.text);copy.textContent='Copied'}
   catch{copy.textContent='Select the reply to copy'}
   setTimeout(()=>copy.textContent='Copy',2400)
 })
 const into=button('Use as brief ↗',()=>{
   close();window.openFmpStudio(pair.text)
 })
 if(pair.text.length<=700)a.append(copy,into)
 else a.append(copy,button('Shorten',()=>launch('Summarize your previous answer in 50 words as a brief.',null,true)))
 a.append(button('Try again',()=>launch(pair.prompt,null,true)))
 row.append(a)
}
function line(prompt){
 thread.append(el('p','from-you',prompt))
 const row=el('div','from-fmp'),part=el('div','answer')
 row.append(el('b','speaker','FMP'),part);thread.append(row)
 return {row,part}
}
function display(node,text){
 // Keep generated content inert. Support emphasis and inline code without interpreting HTML.
 node.replaceChildren()
 for(const bit of text.split(/(\*\*[^*\n]+\*\*|\x60[^\x60\n]+\x60)/g)){
   if(bit.startsWith('**')&&bit.endsWith('**')&&bit.length>4)node.append(el('strong','',bit.slice(2,-2)))
   else if(bit.startsWith('\x60')&&bit.endsWith('\x60')&&bit.length>2)node.append(el('code','',bit.slice(1,-1)))
   else node.append(document.createTextNode(bit))
 }
}
function switchTo(item){
 if(current!==item&&input.value.trim()&&!chats.includes(current))chats.unshift(current)
 current.draft=input.value;current=item;input.value=item.draft;input.setCustomValidity('')
 thread.replaceChildren()
 for(const pair of item.pairs){
   const {row,part}=line(pair.prompt)
   display(part,pair.text)
   if(pair.message)row.append(el('p','response-note',pair.message))
   if(pair.text)actions(row,pair)
   else row.append(button('Retry',()=>launch(pair.prompt,null,true)))
 }
 if(item.pending){const {row,part}=line(item.pending);item.inFlight={row,part};part.textContent=item.preview||'Preparing a reply…'}
 const empty=!item.pairs.length&&!item.pending
 $('desk').classList.toggle('empty',empty)
 $('wipe').hidden=empty||item===running
 const ctx=item.ctx
 $('context-title').textContent=ctx?.title||'What’s on your mind?'
 $('context-copy').textContent=ctx?ctx.info+(ctx.detail?' The current example is attached in this tab.':''):'Try FMP with a small edge model running on your device. Ask a question, shape an idea or make a plan.'
 $('starters').replaceChildren()
 if(ctx){
   const b=button(ctx.question,()=>launch(ctx.question,null,true))
   b.className='ctx-ask';$('starters').append(b)
 }else for(const i of [0,1,2,5]){
   const [category,title,q]=scenes[i]
   const b=button(title,()=>launch(q,null,true))
   b.prepend(el('small','',category));b.title=q
   $('starters').append(b)
 }
 input.placeholder=empty?'Ask anything, or paste a rough idea…':'Ask a follow-up…'
 recent();controls();scroll()
}
function launch(prompt='',ctx=null,reuse=false){
 if(!reuse&&(ctx||prompt))switchTo(fresh(ctx))
 show()
 if(prompt){
   if(input.value.trim()&&input.value!==prompt&&!confirm('Replace your unsent message?'))return
   input.value=prompt;input.setCustomValidity('')
   if(!running&&!session.state.busy)$('ask-form').requestSubmit()
 }
}
$('fresh-chat').onclick=()=>{switchTo(fresh());show()}
$('wipe').onclick=()=>{
 if(current===running||!confirm('Clear this conversation from this tab?'))return
 chats=chats.filter(x=>x!==current);input.value='';switchTo(fresh())
}
input.oninput=()=>input.setCustomValidity('')
input.onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){
   e.preventDefault();$('ask-form').requestSubmit()
 }
}
function controls(){
 const state=session.state
 $('send').disabled=!!running||state.busy
 $('chat-mode').disabled=!!running||state.busy
 $('auto-set').disabled=state.busy||!!running
 $('cancel-ai').hidden=!running&&!state.busy&&!['loading','checking','starting'].includes(state.state)
 $('cancel-ai').textContent=state.busy?'Stop draft':running?'Stop':'Stop download'
 $('wipe').hidden=!current.pairs.length||current===running
}
$('ask-form').onsubmit=async e=>{
 e.preventDefault()
 if(running||session.state.busy)return
 const question=input.value.trim()
 if(!question){input.setCustomValidity('Enter a question first.');input.reportValidity();return}
 const item=current
 if(item.pairs.at(-1)?.prompt===question&&!item.pairs.at(-1).text)item.pairs.pop()
 const turns=item.pairs.filter(p=>p.text).slice(-2).flatMap(p=>[{role:'user',content:p.prompt},{role:'assistant',content:p.text}])
 running=item;item.pending=question;item.preview=''
 chats=[item,...chats.filter(x=>x!==item)]
 input.value=''
 switchTo(item)
 const snapshot=item.ctx
 const context=[]
 if(snapshot||/\b(fmp|first motion protocol|blood engine)\b/i.test(question))context.push(facts)
 if(snapshot)context.push(snapshot.info)
 if(/\b(invitation|invite|announcement|flyer)\b/i.test(question))
   context.push('Write only the requested message. Keep the exact event name. Omit unknown times, locations and themes.')
 const stream=text=>{
   item.preview=text
   if(item!==current)return
   const bottom=feed.scrollHeight-feed.scrollTop-feed.clientHeight<80
   item.inFlight.part.textContent=text
   if(bottom)scroll()
 }
 const done=(text,message)=>{
   running=null;item.pending='';item.preview='';delete item.inFlight
   if(text)message=[message,checkDetails(text,[question,...item.pairs.map(p=>p.prompt)].join(' '))].filter(Boolean).join(' ')
   item.pairs.push({prompt:question,text:text||'',message})
   if(item===current){
    if(!text&&!input.value)input.value=question
    switchTo(item)
   }else controls()
 }
 if(!snapshot&&/\b(write|create|imagine|design|brainstorm|suggest|story|film|scene|business|sound)\b/i.test(question)){
   try{
     const plan=await window.fmpPlan(question)
     if(plan.scope==='explore'&&plan.domain!=='general')context.push('Consider silently: '+plan.question)
   }catch{}
 }
 const detail=snapshot?.detail?'\nCurrent tool data for reference:\n'+snapshot.detail:''
 if(running!==item||item.pending!==question)return
 const ok=session.ask({type:'ask',question:question+detail,context:context.join(' '),turns},stream,done)
 if(!ok)done(null,'Finish the current draft first, then retry.')
}
function power({state,percent=0,label,auto,mode}){
 const loading=['loading','checking','starting'].includes(state)
 const mb=mode==='Quick'?'245':'745'
 const caption=state==='idle'?'On demand · ~'+mb+' MB':state==='error'?'Unavailable · Retry by sending':state==='ready'?'Ready on this device':label||mode
 $('start-label').textContent=$('ai-state').textContent=caption
 $('mini-state').textContent=loading?(percent?percent+'%':'~'+mb+' MB'):state==='thinking'?'Writing…':state==='ready'?'Ready':state==='error'?'Retry':'On demand'
 $('guide').dataset.power=state
 $('companion').dataset.power=state
 one('.runner').dataset.power=state
 $('auto-set').textContent='Auto-load '+(auto?'on':'off')
 $('auto-set').setAttribute('aria-pressed',String(auto))
 for(const bar of document.querySelectorAll('#first-light progress,#companion progress,.runner progress')){
   bar.hidden=!loading;bar.value=percent
 }
 $('halt').hidden=$('start-stop').hidden=!loading
 controls()
}
window.addEventListener('fmp-power',e=>power(e.detail))
$('auto-set').onclick=()=>session.auto(!session.state.auto)
$('cancel-ai').onclick=()=>session.stop(!session.state.loaded)
$('halt').onclick=$('start-stop').onclick=()=>session.stop(true)
// Dock the chip under the phone composer until the visitor scrolls past it.
const slot=$('chip-slot'),runner=one('.runner'),narrow=matchMedia('(max-width:760px)')
function positionChip(){
 const target=narrow.matches?slot:$('companion')
 if(runner.parentElement!==target)target.prepend(runner)
 slot.classList.toggle('docked',narrow.matches&&slot.getBoundingClientRect().bottom>0)
}
narrow.addEventListener('change',positionChip)
window.addEventListener('scroll',positionChip,{passive:true})
positionChip()
$('companion').hidden=false
switchTo(current)
power(session.state)
if(location.hash==='#chat')show()
session.background()
})()
