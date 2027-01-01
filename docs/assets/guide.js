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
const guide=JSON.parse($('guide-data').textContent)
const shell=$('aid-shell').content
const component=cls=>document.importNode(shell.querySelector('.'+cls),true)
function appendActions(row,ids,commands){
 for(const id of ids){
   const [action,title]=guide.buttons[id]
   row.append(button(title,commands[action]))
 }
}
const toolIndex=key=>guide.tools.indexOf(key)
const badge=(state,mode)=>guide.badges[guide.badge.at(2*guide.states.indexOf(state)+(mode==='Quick'))]
function route(question,key,attached,pair){
 const core=window.fmpMotion?.core
 if(!core?.guide_step){
   const [plan,identify,invite]=guide.words.map(words=>new RegExp('\\b('+words.join('|')+')\\b','i').test(question))
   return [key==='angles'||!attached&&plan,identify,invite,!!key,!!key||pair]
 }
 const bytes=new TextEncoder().encode(question),size=Math.max(bytes.length,1),p=core.blood_alloc(size,16)>>>0
 if(!p)throw Error('Guide memory unavailable')
 try{
  new Uint8Array(core.memory.buffer,p,bytes.length).set(bytes)
  const flags=core.guide_step(toolIndex(key),attached,pair,p,bytes.length)
  return [1,2,4,8,16].map(bit=>!!(flags&bit))
 }finally{core.blood_free(p,size)}
}
const stopAI=()=>session.stop(!session.state.loaded)
const voice=window.FMPVoice,seed=$('seed'),sendSeed=one('#launch-studio [type=submit]')
const homeTitle=$('context-title'),homeCopy=$('context-copy')
const welcome={title:homeTitle.textContent,info:homeCopy.textContent,placeholder:input.placeholder}
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(pointer:fine)')
const center=node=>node.scrollIntoView({block:'center'})
const editors=Object.fromEntries(guide.fields.map((row,i)=>[guide.tools[i],[...document.querySelectorAll(row[9])]]))
const shots=editors.blood,brief=editors.angles[0]
function reveal(key){
 close()
 if($(key).hidden)$(key+'-tab').click()
}
function openDraft(text){return window.openFmpStudio(text,0,true)}
voice?.attach(input,$('send'))
voice?.attach(seed,sendSeed)
const starters=window.fmpIdeas,{bank}=starters
const scenes=bank.scenes.map(s=>[s.category,s.label,bank.starters[s.slot].prompt,s.result,s.button,s.tool])
$('ideas').hidden=false
one('.launch-mode').hidden=false
let index=0
function scene(i){
 index=i
 if(!seed.readOnly&&starters.situations.includes(seed.value))seed.value=scenes[i][2]
 const [name,,prompt,reply,action]=scenes[i]
 ;[...$('scene-options').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 $('scene-count').textContent='0'+(i+1)+' / 0'+scenes.length
 $('scene-type').textContent=name+' · Example'
 $('scene-prompt').textContent=prompt
 $('scene-how').textContent=reply
 $('scene-tool').textContent=action+' ↗'
 if(!reduced.matches)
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
function tryScene(i){
 const [,,prompt,,,tool]=scenes[i]
 if(tool==='studio')return openDraft(prompt)
 if(tool==='angles'){
   if(brief.value.trim()&&!starters.sample(brief.value)&&brief.value!==prompt&&!confirm('Replace the text in Explore an idea?'))return
   brief.value=prompt;brief.dispatchEvent(new Event('input'))
 }
 if(tool==='batch'&&!toolHelp.batch.runExample())return
 if(tool==='blood'){
   if(shots.some(t=>t.value!==t.defaultValue)&&!filmNote.textContent&&!confirm('Replace the comparison with the bakery example?'))return
   const cells=starters.pair(prompt)
   shots.forEach((t,j)=>{t.value=cells[j]})
   shots[0].dispatchEvent(new Event('input',{bubbles:true}))
   filmNote.textContent=prompt
 }
 visit(tool)
 const fields=guide.fields[toolIndex(tool)]
 if(fields)$(fields[0]).requestSubmit()
 const spot=fields?.[10]||guide.checks[tool].message
 $(spot).scrollIntoView({block:tool==='blood'?'end':'center'})
}
$('scene-tool').onclick=()=>tryScene(index)
const filmNote=el('p','film-brief')
filmNote.id='film-brief'
one('#blood .tooltitle > div').append(filmNote)
const clearFilm=()=>filmNote.textContent=''
$('compare-form').addEventListener('input',clearFilm)
for(const id of ['compare-clear','compare-reset'])$(id).addEventListener('click',clearFilm)
let draft=false,sample=0
const chatMode=$('chat-mode'),draftMode=$('model-size')
chatMode.value=draftMode.value
draftMode.addEventListener('change',()=>{chatMode.value=draftMode.value})
chatMode.onchange=()=>{
 if(chatMode.value==='detail'&&!confirm('Detailed uses about 745 MB on first use and can be slower. Switch chat and drafts to Detailed?')){
  chatMode.value=draftMode.value;return
 }
 draftMode.value=chatMode.value;draftMode.dispatchEvent(new Event('change'))
}
function mode(on){
 draft=on
 $('quick-ask').setAttribute('aria-pressed',String(!on))
 $('quick-draft').setAttribute('aria-pressed',String(on))
 const text=on?'Describe the draft you want to make…':'What can I help you figure out?'
 one('label[for="seed"]').textContent=seed.placeholder=text
 sendSeed.firstChild.textContent=on?'Make a draft ':'Ask FMP '
 seed.focus({preventScroll:true})
}
$('quick-ask').onclick=()=>mode(false)
function startDraft(){
 const value=seed.value.trim()
 if(!value)seed.value=scenes[index][2]
 openDraft(seed.value.trim())
}
$('quick-draft').onclick=()=>{
 if(seed.readOnly)return
 mode(true)
 startDraft()
}
$('spark').onclick=()=>{
 if(seed.readOnly)return
 if(seed.value.trim()&&!starters.sample(seed.value)&&!confirm('Replace your message with an example?'))return
 const i=sample++%scenes.length
 scene(i)
 seed.value=scenes[i][2]
 if(draft)startDraft()
 else tryScene(i)
}
$('launch-studio').onsubmit=e=>{
 e.preventDefault()
 if(draft)return startDraft()
 launch(seed.value.trim())
}
$('scene-try').onclick=()=>launch(scenes[index][2])
const topics=Object.fromEntries(bank.topics.map(t=>[t.key,t]))
function contextFor(key){
 const [title,info,example,id]=topics[key].content
 if(toolHelp[key]){
   const {question,detail}=toolHelp[key].state()
   return {title,info,question,detail}
 }
 const raw=key==='ideas'?scenes[index].slice(2,4).join(' '):id?($(id).value??$(id).textContent).trim():''
 const detail=key==='blood'?['A','B'].map((name,i)=>'Idea '+name+' — '+shots.slice(i*3,i*3+3).map(t=>t.value.slice(0,70)).join(', ')).join(' / '):''
 const selected=key==='studio'&&raw?$('lens-text').textContent.slice(0,200):''
 const detailText=[raw.slice(0,275),detail,selected].filter(Boolean).join(' · ')
 const question=(!id||detailText)?example:'How do I get started with this tool?'
 return {title,info,question,detail:detailText}
}
const aids=[]
// Choose a destination before sending. Only a visitor action writes to a tool.
// Remember just the last automatic write and invalidate it on manual changes.
function linkTool(aid,panel){
 const {key,field}=aid
 const targets=editors[key],slot=toolIndex(key)
 const editor=key==='studio',compare=targets===shots
 const [destination,name,typedName,title,placeholder,tip,done,after,replace]=guide.fields[slot]
 const values=()=>targets.map(t=>t.value)
 const same=before=>before.every((s,i)=>s===targets[i].value)
 const preset=()=>targets.every(t=>!t.value.trim())||targets.every(t=>t.value===t.defaultValue)
 const dock=component('aid-bind'),[live,ask,hint,undo]=dock.children
 live.onclick=fill
 ask.onclick=()=>mode(!linked)
 const dice=one('#spark svg').cloneNode(true)
 const label=document.createTextNode(name)
 live.append(dice,label)
 let lastPick=-1
 function fill(){
   if(field.readOnly||targets.some(t=>t.disabled)||aid.item?.pending)return
   const text=field.value.trim()
   const sample=compare?!!filmNote.textContent:!text&&!!starters.sample(targets[0].value)
   const flags=+!!text+2*!!$('part-0').value+4*sample+8*(!!last?.example&&same(last.after))
   const step=guide.steps[guide.fill[slot][flags]]
   if(step==='ask'){mode(true);field.form.requestSubmit();return}
   let next
   if(compare){
     lastPick=guide.picks[lastPick+1][Math.floor(Math.random()*2)]
     next=guide.pairs[lastPick]
   }else next=[text||starters.shuffle(targets[0].value)]
   if(step==='open'){
     openDraft(next[0]).then(()=>{
       if(text&&$('request').value===text&&field.value.trim()===text){field.value='';refreshLabel()}
     })
     return
   }
   if(!apply(next,step==='preset'))return
   if(last)last.example=!text
   if(text)field.value=''
   aid.reset()
   if(after)hint.textContent=after
   if(compare)$('pick-ending').scrollIntoView({block:'end'})
   else if(targets[0].getBoundingClientRect().bottom>innerHeight*.8)center(targets[0])
 }
 live.title=title
 const refreshLabel=()=>{
   const typed=!!field.value.trim()
   dice.toggleAttribute('hidden',typed)
   label.textContent=typed?typedName:name
 }
 field.addEventListener('input',refreshLabel)
 undo.onclick=()=>{
   if(!last||!same(last.after)||targets.some(t=>t.disabled))return
   const before=last.before
   last=null
   put(before,false)
   mode(preset())
   hint.textContent='Previous text restored.'
 }
 let linked=true,last=null,writing=false,revision=0
 function mode(on){
   linked=on
   refreshLabel()
   ask.setAttribute('aria-pressed',String(!on))
   field.placeholder=on?placeholder:'Ask about the work below…'
   hint.textContent=on?tip:'Send asks a question. Your work stays as it is.'
 }
 function put(next,run=true){
   writing=true
   targets.forEach((field,i)=>{field.value=next[i]})
   targets[0].dispatchEvent(new Event('input',{bubbles:true}))
   if(run&&!editor)$(destination).requestSubmit()
   writing=false
   revision++
   undo.hidden=!last
   mode(false)
   if(run){
     hint.textContent=done+(compare?$('compare-result').textContent:'')
     if(!reduced.matches)
       for(const t of targets)t.animate([{boxShadow:'0 0 0 3px #ff612b88'},{boxShadow:'0 0 0 0 #ff612b00'}],{duration:950})
   }
 }
 function apply(next,confirmed=false){
   if(targets.some((t,i)=>t.disabled||t.readOnly||!next[i]?.trim()||next[i].length>t.maxLength)){
     aid.status.textContent='Check the field lengths or wait for the draft to finish. Your work is unchanged.'
     return false
   }
   if(!confirmed&&!preset()&&!same(next)&&!confirm(replace))return false
   if(!same(next))last={before:values(),after:next}
   put(next)
   return true
 }
 const changed=()=>{
   if(writing)return
   revision++
   last=null;undo.hidden=true
   mode(preset())
 }
 targets.forEach(t=>t.addEventListener('input',changed))
 for(const b of $(key).querySelectorAll('#compare-change,#compare-reset,#compare-clear'))b.addEventListener('click',changed)
 if(editor)$(key).addEventListener('draft-committed',changed)
 aid.fill=live
 aid.refreshLabel=refreshLabel
 aid.prepare=text=>{
   if(!linked)return {}
   if(!compare)return apply([text])?{entered:true}:null
   if(!preset()&&!confirm('Replace both current ideas with a new comparison?'))return null
   const before=values(),ticket=revision
   return {pair:true,finish:cells=>{
     if(!cells||revision!==ticket||!same(before)||!linked)return false
     return apply(cells,true)
   }}
 }
 aid.writing=()=>writing
 aid.use=(text,cells)=>{
   if(editor&&$('part-0').value){
     close()
     return openDraft(text)
   }
   if(!apply(compare?cells:[text]))return
   if(aid.item)aid.item.ctx=contextFor(key)
   reveal(key)
   if(editor)return window.openFmpStudio(text,undefined,true)
   center($(destination))
 }
 aid.jump=()=>{
   reveal(key)
   center($(destination))
 }
 aid.sync=()=>{if(last&&!same(last.after))changed();else if(linked&&!preset())mode(false)}
 panel.insertBefore(dock,aid.reply)
 mode(preset())
}
function copyReply(text,reply){
 const label=reply?'Copy reply':'Copy'
 const copy=button(label,async()=>{
   try{await navigator.clipboard.writeText(text);copy.textContent='Copied'}
   catch{
     if(reply){
       const range=document.createRange(),sel=getSelection()
       range.selectNodeContents(reply);sel.removeAllRanges();sel.addRange(range)
     }
     copy.textContent=reply?'Selected · copy manually':'Select the reply to copy'
   }
   setTimeout(()=>copy.textContent=label,reply?2200:2400)
 })
 return copy
}
function shortcuts(aid,pair,full=false){
 const row=el('div','aid-actions')
 if(!full)row.append(copyReply(pair.text,aid.reply))
 const {key}=aid
 const source=key!=='blood'&&editors[key]?.[0]
 const offer=!!source&&!pair.sample&&pair.prompt!==source.value
 const existing=pair.cells?.every((v,i)=>v===shots[i].value)
 const {limit,cases}=guide.reply.at(toolIndex(key))
 const variant=key==='blood'&&pair.cells?(existing?1:2):+offer
 appendActions(row,cases[2*variant+(pair.text.length>limit)],{
  text:()=>aid.use(pair.text),prompt:()=>aid.use(pair.prompt),jump:aid.jump,
  both:()=>aid.use('',pair.cells),
  ending:()=>{
   const next=shots.map(t=>t.value)
   next[5]=pair.text
   aid.use('',next)
  },
  view:()=>{
   reveal(key)
   const {message,home}=guide.checks[key],msg=$(message)
   const dest=msg.textContent?msg:$(home)
   center(dest)
  },
  draft:()=>{close();openDraft(pair.text)}
 })
 return row
}
function installAid(key){
 const {content:[title],suggestion}=topics[key],check=guide.checks[key],helper=toolHelp[key]
 const panel=component('aid-panel'),[top,reply,status,box]=panel.children
 const [,suggest,stop,open]=top.children,[field,send]=box.firstElementChild.children
 const aid={key,field,reply,send,suggest,stop,status,item:null}
 suggest.textContent=suggestion
 suggest.onclick=()=>submit(true)
 stop.onclick=stopAI
 open.onclick=()=>{
   helper?.check()
   const item=conversation()
   if(field.value.trim()&&!item.draft&&!(item===current&&input.value.trim())){
     if(item===current)input.value=field.value
     else item.draft=field.value
     field.value=''
   }
   switchTo(item);show()
 }
 open.setAttribute('aria-label','Open AI Studio · '+title)
 field.id='ask-'+key
 field.setAttribute('aria-label','Ask FMP · '+title)
 send.onclick=()=>box.requestSubmit()
 send.append($('send').firstElementChild.cloneNode(true))
 voice?.attach(field,send)
 const target=guide.mounts[key]?one(guide.mounts[key]):$(key)
 if(target.classList.contains('tool'))target.prepend(panel)
 else target.append(panel)
 function conversation(){
   const ctx=contextFor(key)
   if(!aid.item||(!aid.item.pending&&aid.item.ctx.detail!==ctx.detail)){
     if(aid.item)delete aid.item.aid
     aid.item=fresh(ctx);aid.item.aid=aid
   }
   return aid.item
 }
 function submit(sample){
   if(running||session.state.busy||aid.reading)return
   voice?.cancel()
   let question=field.value.trim()
   if(!sample&&!question){
     const src=editors[key]?.[0]
     const step=src&&guide.steps[guide.empty[toolIndex(key)][+!!src.value.trim()+2*!!$('part-0').value]]
     if(!step||step==='focus'){field.focus();status.textContent='Type a question or tap the mic.';return}
     if(step==='open')return window.openFmpStudio(src.value,undefined,true)
     $(step).requestSubmit()
     return center($(step==='compare-form'?'compare-result':step))
   }
   const action=!sample&&aid.prepare?aid.prepare(question):{}
   if(!action)return
   if(!sample&&helper?.receive){
     const result=helper.receive(field.value)
     if(result===false)return
     if(result?.error){status.textContent=result.error;return}
     if(result){question=result;action.routed=true}
   }
   helper?.check()
   const item=conversation()
   if((sample||action.routed)&&check)action.explain=(helper.explainMethod||helper.explainMatch)()
   if(sample)question=item.ctx.detail?item.ctx.question:suggestion
   if(!sample){field.value='';aid.refreshLabel?.()}
   box.querySelector('.voice-note span')?.replaceChildren()
   if(!aid.prepare&&!helper)field.placeholder='Ask a follow-up…'
   respond(item,question,sample,action)
 }
 box.onsubmit=e=>{e.preventDefault();submit(false)}
 field.onkeydown=e=>{
   if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();box.requestSubmit()}
 }
 aid.reset=()=>{
   if(aid.item)delete aid.item.aid
   aid.item=null;reply.hidden=true;reply.textContent='';status.textContent=''
   panel.querySelector('.aid-actions')?.remove()
   if(!aid.prepare&&!helper)field.placeholder='Ask here…'
   aid.refreshLabel?.()
 }
 const invalidate=()=>{
   if(aid.writing?.())return
   if(aid.item&&aid.item.ctx.detail!==contextFor(key).detail)aid.reset()
 }
 if(helper){
   field.placeholder=check.placeholder
   field.addEventListener('paste',e=>{
     const text=e.clipboardData?.getData('text/plain')
     if(!text||field.value.length-field.selectionEnd+field.selectionStart+text.length<=field.maxLength)return
     e.preventDefault()
     status.textContent=check.paste
   })
   const tray=component('aid-tray'),[random,fact]=tray.children
   random.onclick=()=>{
     const name=helper.shuffle()
     if(!name)return
     scenario=name
     refresh()
   }
   random.prepend(one('#spark svg').cloneNode(true))
   const near=button('',()=>{
     submit(true)
     center(panel)
     if(fine.matches)field.focus({preventScroll:true})
   })
   let scenario=''
   const message=$(check.message)
   near.className='aid-near'
   message.after(near)
   panel.classList.add('aid-check')
   tray.prepend(suggest)
   panel.insertBefore(tray,reply)
   const refresh=()=>{
     const current=helper.state()
     aid.reading=current.kind==='pending'
     random.disabled=aid.reading
     near.hidden=!message.textContent||aid.reading
     fact.textContent=(scenario?scenario+' · ':'')+current.summary
     fact.dataset.kind=current.kind
     suggest.textContent=current.label
     near.textContent='Ask FMP · '+current.label+' ↑'
     controls()
   }
   aid.near=near
   // A changed input can leave the same counts. Discard the old explanation anyway.
   target.addEventListener('fmp-change',()=>{
     scenario=''
     if(aid.item)aid.reset()
     refresh()
   })
   aid.refresh=refresh
 }else if(editors[key]){
   linkTool(aid,panel)
   target.addEventListener('input',e=>{if(!panel.contains(e.target)&&!aid.writing())aid.reset()})
   target.addEventListener('click',e=>{if(e.target.closest('button')&&!panel.contains(e.target))requestAnimationFrame(invalidate)})
   const data=$(topics[key].content[3])
   if(data&&data.tagName!=='TEXTAREA')new MutationObserver(invalidate).observe(data,{childList:true,subtree:true})
   const tab=$(key+'-tab')
   tab.addEventListener('click',()=>{aid.sync();invalidate()})
 }
 aids.push(aid)
 aid.refresh?.()
}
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
let leaving
function show(){
 if(!chat.open){
   voice?.cancel()
   priorFocus=document.activeElement
   returnHash=location.hash==='#chat'?'':location.hash
   if(location.hash!=='#chat')history.replaceState(history.state,'','#chat')
   chat.showModal()
   window.dispatchEvent(new Event('fmp-visibility'))
   $('assistant-open').setAttribute('aria-expanded','true')
 }
 rail(false);scroll()
 if(fine.matches)input.focus({preventScroll:true})
}
function close(){
 if(!chat.open)return
 voice?.cancel()
 if(leaving){leaving.cancel();leaving=null}
 chat.classList.remove('leaving')
 rail(false);chat.close();window.dispatchEvent(new Event('fmp-visibility'))
 if(location.hash==='#chat')history.replaceState(history.state,'',location.pathname+location.search+returnHash)
 $('assistant-open').setAttribute('aria-expanded','false')
 priorFocus?.focus({preventScroll:true})
}
function leave(home=false){
 if(leaving||!chat.open)return
 voice?.cancel()
 if(home){
   returnHash='';priorFocus=one('header .logo')
   window.scrollTo({top:0,behavior:'instant'})
 }
 if(reduced.matches||!chat.animate){close();return}
 chat.classList.add('leaving')
 leaving=chat.animate([
   {transform:'translateY(0)',borderRadius:'0'},
   {transform:'translateY(5%)',borderRadius:'26px 26px 0 0',offset:.26},
   {transform:'translateY(102%)',borderRadius:'28px 28px 0 0'}
 ],{duration:340,easing:'cubic-bezier(.55,.02,.25,1)',fill:'forwards'})
 leaving.onfinish=close
}
chat.oncancel=e=>{e.preventDefault();if(!$('rail-cover').hidden)rail(false);else leave()}
$('dismiss').onclick=()=>leave()
$('chat-home').onclick=e=>{e.preventDefault();leave(true)}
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
 a.append(copyReply(pair.text))
 const linked=current.aid?.use||toolHelp[current.aid?.key]
 const n=pair.text.length,attached=!!(linked||current.ctx)
 const size=(n>guide.reply[1].limit)+(n>guide.reply[0].limit)
 appendActions(a,guide.chat[3*attached+size],{
   draft:()=>{close();openDraft(pair.text)},
   shorten:()=>launch('Summarize your previous answer in 50 words as a brief.',true),
   again:()=>launch(pair.prompt,true),
   explore:()=>aids.find(a=>a.key==='angles').use(pair.text)
 })
 row.append(a)
 if(linked)row.append(shortcuts(current.aid,pair,true))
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
 if(current!==item)voice?.cancel()
 if(current!==item&&input.value.trim()&&!chats.includes(current))chats.unshift(current)
 current.draft=input.value;current=item;input.value=item.draft;input.setCustomValidity('')
 thread.replaceChildren()
 for(const pair of item.pairs){
   const {row,part}=line(pair.prompt)
   display(part,pair.text)
   if(pair.message)row.append(el('p','response-note',pair.message))
   if(pair.text)actions(row,pair)
   else row.append(button('Retry',()=>launch(pair.prompt,true)))
 }
 if(item.pending){const {row,part}=line(item.pending);item.inFlight={row,part};part.textContent=item.preview||'Preparing a reply…'}
 const empty=!item.pairs.length&&!item.pending
 $('desk').classList.toggle('empty',empty)
 $('wipe').hidden=empty||item===running
 const ctx=item.ctx
 homeTitle.textContent=ctx?.title||welcome.title
 homeCopy.textContent=ctx?ctx.info+(ctx.detail?' The current example is attached in this tab.':''):welcome.info
 $('starters').replaceChildren()
 if(ctx){
   const b=button(ctx.question,()=>launch(ctx.question,true))
   b.className='ctx-ask';$('starters').append(b)
 }else for(const i of bank.chat){
   const [category,title,q]=scenes[i]
   const b=button(title,()=>launch(q,true))
   b.prepend(el('small','',category));b.title=q
   $('starters').append(b)
 }
 input.placeholder=empty?welcome.placeholder:'Ask a follow-up…'
 recent();controls();scroll()
}
function launch(prompt,reuse=false){
 if(!reuse&&prompt)switchTo(fresh())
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
 current.aid?.reset()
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
 const loading=badge(state.state,state.mode)[2]
 const [busy,hideStop,cancel]=guide.controls[+!!running+2*state.busy+4*!!loading]
 for(const aid of aids){
   const live=!!running&&aid.item===running
   aid.send.disabled=aid.suggest.disabled=!!busy||!!aid.reading
   if(aid.near)aid.near.disabled=aid.send.disabled
   if(aid.fill)aid.fill.disabled=aid.send.disabled
   aid.stop.hidden=!live
   if(live&&!running.preview)aid.reply.textContent=loading?$('ai-state').textContent:'Preparing a reply…'
 }
 $('send').disabled=chatMode.disabled=$('auto-set').disabled=!!busy
 $('cancel-ai').hidden=!!hideStop
 $('cancel-ai').textContent=cancel
 $('wipe').hidden=!current.pairs.length||current===running
}
$('ask-form').onsubmit=async e=>{
 e.preventDefault()
 if(running||session.state.busy)return
 const question=input.value.trim()
 if(!question){input.setCustomValidity('Enter a question first.');input.reportValidity();return}
 input.value=''
 respond(current,question)
}
async function respond(item,question,standalone=false,action={}){
 if(item.pairs.at(-1)?.prompt===question&&!item.pairs.at(-1).text)item.pairs.pop()
 if(item.aid){
   item.aid.reply.parentNode.querySelector('.aid-actions')?.remove()
   item.aid.reply.classList.remove('checked-advice')
   item.aid.reply.hidden=false;item.aid.reply.textContent='Preparing a reply…'
   item.aid.status.textContent=''
 }
 const history=standalone?[]:item.pairs.filter(p=>p.text).slice(-2).map(({prompt,text})=>({prompt,text}))
 running=item;item.pending=question;item.preview=''
 chats=[item,...chats.filter(x=>x!==item)]
 if(item===current)switchTo(item)
 else{recent();controls()}
 const snapshot=item.ctx
 const stream=text=>{
   if(action.explain)return
   item.preview=text
   if(item.aid)item.aid.reply.textContent=text
   if(item!==current)return
   const bottom=feed.scrollHeight-feed.scrollTop-feed.clientHeight<80
   item.inFlight.part.textContent=text
   if(bottom)scroll()
 }
 const done=(text,message,cells)=>{
   running=null;item.pending='';item.preview='';delete item.inFlight
   if(text&&action.explain)text=action.explain(text)
   if(text)message=[message,checkDetails(text,[question,...item.pairs.map(p=>p.prompt)].join(' '))].filter(Boolean).join(' ')
   if(action.pair&&cells){
     if(item.aid&&action.finish(cells))item.ctx=contextFor('blood')
     else message='The comparison changed. Use both ideas to apply this suggestion.'
   }
   const pair={prompt:question,text:text||'',message,sample:standalone,cells}
   item.pairs.push(pair)
   if(item.aid){
     const {field,reply,status}=item.aid
     reply.classList.toggle('checked-advice',!!action.explain)
     reply.hidden=!text
     display(reply,text||'')
     if(text)reply.after(shortcuts(item.aid,pair))
     status.textContent=message||''
     if(!text&&!field.value&&!field.readOnly){field.value=question;item.aid.refreshLabel?.()}
   }
   if(item===current){
    if(!text&&!input.value&&!input.readOnly)input.value=question
    switchTo(item)
   }else controls()
 }
 const entered=action.entered?item.aid.key:''
 const [planIt,identify,invitation,hideInfo,hideDetail]=route(question,entered,!!snapshot,!!action.pair)
 let plan
 if(planIt){
   try{plan=await window.fmpPlan(question)}catch{}
 }
 if(running!==item||item.pending!==question)return
 // Only the visible tool and up to two completed exchanges go to the local worker.
 const page={history,entered,tool:!!snapshot,info:hideInfo?'':snapshot?.info,
  detail:hideDetail?'':snapshot?.detail,identify,invitation,
  planned:!!plan,scope:plan?.scope,domain:plan?.domain,direction:plan?.question}
 const ok=session.ask({type:'ask',buildPair:!!action.pair,question,page},stream,done)
 if(!ok)done(null,'Finish the current draft first, then retry.')
}
function power({state,percent=0,label,auto,mode}){
 const [caption,mini,loading]=badge(state,mode)
 $('start-label').textContent=$('ai-state').textContent=caption||label||mode
 $('mini-state').textContent=loading&&percent?percent+'%':mini
 for(const target of [chat,$('companion'),runner])target.dataset.power=state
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
$('cancel-ai').onclick=stopAI
$('halt').onclick=$('start-stop').onclick=()=>session.stop(true)
// Dock the chip under the phone composer until the visitor scrolls past it.
const slot=$('chip-slot'),runner=one('.runner'),narrow=matchMedia('(max-width:760px)')
function positionChip(){
 const target=narrow.matches?slot:$('companion')
 if(runner.parentElement!==target)target.prepend(runner)
 const docked=narrow.matches&&slot.getBoundingClientRect().bottom>0
 slot.classList.toggle('docked',docked)
 // Keep the floating shortcut clear of the actual controls, including after an inline reply grows.
 const chip=runner.getBoundingClientRect()
 const covers=!docked&&protectedAreas.some(area=>{
   const bounds=area.getBoundingClientRect()
   return bounds.right>chip.left-6&&bounds.bottom>chip.top-6&&bounds.top<chip.bottom+6
 })
 runner.classList.toggle('out-of-way',covers&&!runner.contains(document.activeElement))
}
let protectedAreas=[]
narrow.addEventListener('change',positionChip)
window.addEventListener('scroll',positionChip,{passive:true})
window.addEventListener('resize',positionChip)
if(window.ResizeObserver){
 const observer=new ResizeObserver(positionChip)
 observer.observe(runner)
}
Object.keys(topics).forEach(installAid)
protectedAreas=[...document.querySelectorAll('.aid-panel,.aid-near,.tool textarea,.tool input,.tool .actions,.repo-steps,.install .primary,#pick-ending,.draft-tools,#preview-tools,#lens-buttons,.questions > details,footer a,footer button')]
if(window.ResizeObserver){
 const refresh=new ResizeObserver(positionChip)
 document.querySelectorAll('.aid-panel,.tool').forEach(p=>refresh.observe(p))
}
positionChip()
$('scene-options').addEventListener('click',()=>aids.find(a=>a.key==='ideas').reset())
$('companion').hidden=false
switchTo(current)
power(session.state)
if(location.hash==='#chat')show()
session.background()
})()
