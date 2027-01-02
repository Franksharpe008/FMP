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
const voice=window.FMPVoice
voice?.attach(input,$('send'))
voice?.attach($('seed'),one('#launch-studio [type=submit]'))
const scenes=[
 ['Business','Who would buy it?',window.fmpIdeas.situations[0],
 'Label one empty bottle with a price. Ask coworkers and strangers separately to reserve one. Count reservations, then check how many turn into purchases before ordering more.','Draft a business test','studio'],
 ['Film','A five-second story',window.fmpIdeas.situations[1],
 'Start on a single amber pane. Pull back as every light on the block goes out except that window. In the last beat, a hand turns the sign to OPEN.','Compare two endings','blood'],
 ['Everyday','A quick plan',window.fmpIdeas.situations[2],
 'Give the sink five minutes, the counters five and the table five. Spend the last five putting out glasses and a pitcher of water. Leave the drawers alone.','Explore this idea','angles'],
 ['Sound','A world in one room',window.fmpIdeas.situations[3],
 'Start with the fridge hum. Rub a wet finger along a glass rim for the rising whine. Cut both sounds the instant a fork lifts off the counter.','Draft a sound scene','studio'],
 ['Work','A missing delivery',window.fmpIdeas.situations[4],
 'Match order IDs first. Set duplicates aside and compare run labels before disputing quantities. The sample check finds four problems. Load the corrections and run it again.','Check sample CSVs','batch'],
 ['Writing','A personal note',window.fmpIdeas.situations[5],
 'I used to set my alarm for two minutes before your call. You gave me a reason to get up before I had somewhere to go.','Draft a note','studio']
]
$('ideas').hidden=false
one('.launch-mode').hidden=false
let index=0
function scene(i){
 index=i
 if(!$('seed').readOnly&&window.fmpIdeas.situations.includes($('seed').value))$('seed').value=scenes[i][2]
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
 const fromChat=chat.open&&id!=='top'
 close()
 if(fromChat){
   $('back-to-chat').hidden=false
   document.documentElement.classList.add('from-studio')
   for(const link of document.querySelectorAll('#rail [data-view]')){
     if(link.dataset.view===id)link.setAttribute('aria-current','location')
     else link.removeAttribute('aria-current')
   }
 }
 if($(id+'-tab')){
   $(id+'-tab').click()
   $('lab').scrollIntoView({behavior:'instant'})
   $(id+'-tab').focus({preventScroll:true})
 }else{
   history.replaceState(history.state,'','#'+id)
   $(id).scrollIntoView({behavior:'instant'})
   if(id==='planner')one('#job-times input:checked')?.focus({preventScroll:true})
 }
}
function tryScene(i){
 const [,,prompt,,,tool]=scenes[i]
 if(tool==='studio')return window.openFmpStudio(prompt,0,true)
 if(tool==='angles'){
   if($('brief').value.trim()&&!window.fmpIdeas.sample($('brief').value)&&$('brief').value!==prompt&&!confirm('Replace the text in Explore an idea?'))return
   $('brief').value=prompt;$('brief').dispatchEvent(new Event('input'))
 }
 if(tool==='batch'){
   if(!toolHelp.batch.runExample())return
 }
 if(tool==='blood'){
   const changed=Array.from(document.querySelectorAll('#compare-form textarea')).some(t=>t.value!==t.defaultValue)
   if(changed&&!$('film-brief').textContent&&!confirm('Replace the comparison with the bakery example?'))return
   const cells=window.fmpIdeas.pair(prompt)
   const fields=[...document.querySelectorAll('#compare-form textarea')]
   fields.forEach((t,j)=>{t.value=cells[j]})
   fields[0].dispatchEvent(new Event('input',{bubbles:true}))
   $('film-brief').textContent=prompt
 }
 visit(tool)
 if(tool!=='batch')$(tool==='angles'?'brief-form':'compare-form').requestSubmit()
 const spot=tool==='batch'?'csv-msg':tool==='blood'?'pick-ending':'brief'
 $(spot).scrollIntoView({block:tool==='blood'?'end':'center'})
}
$('scene-tool').onclick=()=>tryScene(index)
const filmNote=el('p','film-brief')
filmNote.id='film-brief'
one('#blood .tooltitle > div').append(filmNote)
const clearFilm=()=>filmNote.textContent=''
$('compare-form').addEventListener('input',clearFilm)
for(const id of ['compare-clear','compare-reset'])$(id).addEventListener('click',clearFilm)
let sample=0
$('chat-mode').value=$('model-size').value
$('model-size').addEventListener('change',()=>{$('chat-mode').value=$('model-size').value})
$('chat-mode').onchange=()=>{
 const pick=$('chat-mode'),old=$('model-size')
 if(pick.value==='detail'&&!confirm('Detailed uses about 745 MB on first use and can be slower. Switch chat and drafts to Detailed?')){
  pick.value=old.value;return
 }
 old.value=pick.value;old.dispatchEvent(new Event('change'))
}
const firstIdea=$('seed')
firstIdea.oninput=()=>firstIdea.setCustomValidity('')
function exploreFirst(text){
 if(firstIdea.readOnly)return
 if(!text){firstIdea.setCustomValidity('Enter an idea or try the example.');firstIdea.reportValidity();return}
 const brief=$('brief')
 if(brief.value.trim()&&brief.value.trim()!==text&&!window.fmpIdeas.sample(brief.value)&&!confirm('Replace the text in Explore an idea?'))return
 firstIdea.setCustomValidity('')
 firstIdea.value=brief.value=text
 brief.dispatchEvent(new Event('input',{bubbles:true}))
 visit('angles')
 $('brief-form').requestSubmit(one('#brief-form [type=submit]'))
}
$('quick-ask').onclick=()=>{if(!firstIdea.readOnly)launch(firstIdea.value.trim())}
$('quick-draft').onclick=()=>{
 if(!firstIdea.readOnly)window.openFmpStudio(firstIdea.value.trim(),0,false)
}
$('spark').onclick=()=>{
 if(firstIdea.readOnly)return
 if(firstIdea.value.trim()&&!window.fmpIdeas.sample(firstIdea.value)&&!confirm('Replace your idea with an example?'))return
 const next=sample++%scenes.length
 exploreFirst(scenes[next][2])
 if(firstIdea.value===scenes[next][2])scene(next)
}
$('launch-studio').onsubmit=e=>{e.preventDefault();exploreFirst(firstIdea.value.trim())}
$('scene-try').onclick=()=>launch(scenes[index][2])
const facts='FMP is an open-source skill for AI agents. Blood is the programming language behind its checking engine. You can try the tools in this browser. Install FMP from GitHub for your own agent.'
const cases={
 ideas:['Make it your own','This is a sample situation. Help adapt the example to the visitor’s needs.','How could I try a simpler version today?'],
 support:['Get involved','Visitors can share feedback or contribute through GitHub. For donations, use the Ask Frank about donating link in Get involved. Never invent payment details. Leave private information out of public reports.','How can I describe a problem so someone can reproduce it?'],
 studio:['Refine the brief','The draft editor writes three sections. Lock any you want to keep exactly.','Help me sharpen my brief while keeping its original intent.','request'],
 angles:['Explore another direction','FMP offers three creative directions for your idea.','Give me a surprising alternative that keeps the original purpose.','brief'],
 blood:['Rethink the reveal','Blood checks for matching words in two or more of three fields. Similar structure can hide behind new wording.','What could I change about the timing or cause of the second reveal?','compare-result'],
 teach:['Explain the method','FMP learns a list transformation from three pairs and checks two more. Use | between items. Explain only the operations in the current result. Use the checker’s exact test numbers and differences.','How could I test this rule with one more example?','program'],
 batch:['Understand a mismatch','FMP matches text IDs exactly. The Expected CSV header is id,run,value,keep and Returned is id,run,value. True protects the value. You only see a summary. Matching files do not prove source accuracy. Never invent records or tell the visitor to overwrite a protected value.','What should I check first if two deliveries disagree?','csv-msg'],
 capabilities:['Discover FMP','The Blood engine can flag repeated creative choices and stale handoffs. The full skill can carry verified work between sessions.','How would FMP help me move a project between agents?'],
 install:['Get FMP on GitHub','The Get FMP on GitHub button opens the Franksharpe008/FMP repository. Its README offers Download ZIP, Install with Git, setup and undo, and a booking example. Direct visitors there for installation. Never give install commands or direct file links. The full skill adds local checks and handoffs between sessions.','What can the full skill do with my agent?'],
}
function contextFor(key){
 const [title,info,example,id]=cases[key]
 if(toolHelp[key]){
   const {question,detail}=toolHelp[key].state()
   return {title,info,question,detail}
 }
 const raw=key==='ideas'?scenes[index].slice(2,4).join(' '):id?($(id).value??$(id).textContent).trim():''
 const detail=key==='blood'?['A','B'].map((name,i)=>'Idea '+name+' — '+[0,1,2].map(j=>$('idea-'+i+'-'+j).value.slice(0,70)).join(', ')).join(' / '):''
 const selected=key==='studio'&&raw?$('lens-text').textContent.slice(0,200):''
 const detailText=[raw.slice(0,275),detail,selected].filter(Boolean).join(' · ')
 const question=(!id||detailText)?example:'How do I get started with this tool?'
 return {title,info,question,detail:detailText}
}
const aids=[]
const prompts={
 ideas:'Adapt this example to my life',
 studio:'Make my brief clearer',
 angles:'Help me find a fresh angle',
 blood:'Give the second idea a different ending',
 teach:'Explain how to test a rule',
 batch:'Help me understand a mismatch',
 capabilities:'What could I do with FMP?',
 install:'Which GitHub option should I use?',
 support:'Help me report a problem'
}
// Choose a destination before sending. Only a visitor action writes to a tool.
// Remember just the last automatic write and invalidate it on manual changes.
function linkTool(aid,panel){
 const {key,field}=aid
 const editor=key==='studio',compare=key==='blood'
 const targets=compare?[...document.querySelectorAll('#compare-form textarea')]:[$(editor?'request':'brief')]
 const destination=compare?'compare-form':editor?'request':'brief-form'
 const values=()=>targets.map(t=>t.value)
 const same=before=>before.every((s,i)=>s===targets[i].value)
 const preset=()=>targets.every(t=>!t.value.trim())||targets.every(t=>t.value===t.defaultValue)
 const dock=el('div','aid-bind'),hint=el('span','aid-caption')
 const name=compare?'Build two ideas':editor?'Fill my brief':'Fill & explore'
 const live=button(name,fill),ask=button('Ask only',()=>mode(!linked))
 const dice=one('#spark svg').cloneNode(true)
 live.className='aid-fill'
 live.prepend(dice)
 const label=live.lastChild
 const starters=window.fmpIdeas
 let lastPick=-1
 function fill(){
   if(field.readOnly||targets.some(t=>t.disabled)||aid.item?.pending)return
   const text=field.value.trim()
   if(compare&&text){
     mode(true)
     field.form.requestSubmit()
     return
   }
   let next
   if(compare){
     const options=[
       ['A candle in a railway window','Flames blink out one carriage at a time','A child blows out the last candle','A lighthouse on an empty coast','Ships switch on one by one','Light from their decks draws a path home'],
       ['A tiny paper boat','It sails around a flooded sink','The plug lifts and the boat vanishes','A silver teaspoon','It sails around a flooded sink','The plug lifts and the boat vanishes'],
       ['A red shoelace','It unravels along a sidewalk','A skater pulls it tight to draw a finish line','A streak of red paint','It runs down the stadium wall','The first runner tears through the wet paint']
     ]
     lastPick=(lastPick+1+Math.floor(Math.random()*(options.length-1)))%options.length
     next=options[lastPick]
   }else next=[text||starters.shuffle(targets[0].value)]
   const safe=compare?!!filmNote.textContent||last?.example&&same(last.after):!text&&starters.sample(targets[0].value)&&(!editor||!$('part-0').value)
   if(editor&&$('part-0').value){
     window.openFmpStudio(next[0],0,true).then(()=>{
       if(text&&$('request').value===text&&field.value.trim()===text){field.value='';refreshLabel()}
     })
     return
   }
   if(!apply(next,!!safe))return
   if(last)last.example=!text
   if(text)field.value=''
   aid.reset()
   if(!compare)hint.textContent=editor?'Pick a direction below to see a different version.':'Three ways to develop your idea are below.'
   if(compare)$('pick-ending').scrollIntoView({block:'end'})
   else if(targets[0].getBoundingClientRect().bottom>innerHeight*.8)targets[0].scrollIntoView({block:'center'})
 }
 live.title=compare?'Fill both ideas and compare them':'Use your words or get a surprise idea'
 const refreshLabel=()=>{
   const typed=!!field.value.trim()
   dice.toggleAttribute('hidden',typed)
   label.textContent=typed?(compare?name:editor?'Use my words':'Explore my words'):name
 }
 field.addEventListener('input',refreshLabel)
 hint.setAttribute('role','status')
 const undo=button('Undo',()=>{
   if(!last||!same(last.after)||targets.some(t=>t.disabled))return
   const before=last.before
   last=null
   put(before,false)
   mode(preset())
   hint.textContent='Previous text restored.'
 })
 undo.hidden=true;undo.className='aid-undo'
 let linked=true,last=null,writing=false,revision=0
 function mode(on){
   linked=on
   refreshLabel()
   ask.setAttribute('aria-pressed',String(!on))
   field.placeholder=on?compare?'Describe what to compare…':editor?'Tell me what to draft…':'Type or say your idea…':'Ask about the work below…'
   hint.textContent=on?(compare?'Try a pair or send your own to compare.':editor?'Get a surprise brief or send your own idea.':'Get a surprise idea or send your own to explore.'):'Send asks a question. Your work stays as it is.'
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
     hint.textContent=compare?'Both ideas filled. '+$('compare-result').textContent:editor?'Brief filled. Review it before drafting.':'Your idea is in the tool below.'
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
       for(const t of targets)t.animate([{boxShadow:'0 0 0 3px #ff612b88'},{boxShadow:'0 0 0 0 #ff612b00'}],{duration:950})
   }
 }
 function apply(next,confirmed=false){
   if(targets.some((t,i)=>t.disabled||t.readOnly||!next[i]?.trim()||next[i].length>t.maxLength)){
     aid.status.textContent='Check the field lengths or wait for the draft to finish. Your work is unchanged.'
     return false
   }
   if(!confirmed&&!preset()&&!same(next)&&!confirm(compare?'Replace the two current ideas?':'Replace the current '+(editor?'brief?':'idea?')))return false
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
 aid.linked=()=>linked
 aid.writing=()=>writing
 aid.use=(text,cells)=>{
   if(editor&&$('part-0').value){
     if(chat.open)close()
     return window.openFmpStudio(text,0,true)
   }
   if(!apply(compare?cells:[text]))return
   if(aid.item)aid.item.ctx=contextFor(key)
   if(chat.open)close()
   if($(key).hidden)$(key+'-tab').click()
   if(editor)return window.openFmpStudio(text,undefined,true)
   $(destination).scrollIntoView({block:'center'})
 }
 aid.jump=()=>{
   if(chat.open)close()
   if($(key).hidden)$(key+'-tab').click()
   $(destination).scrollIntoView({block:'center'})
 }
 aid.sync=()=>{if(last&&!same(last.after))changed();else if(linked&&!preset())mode(false)}
 dock.append(live,ask,hint,undo);panel.insertBefore(dock,aid.reply)
 mode(preset())
}
function shortcuts(aid,pair,full=false){
 const row=el('div','aid-actions')
 const copy=button('Copy reply',async()=>{
   try{await navigator.clipboard.writeText(pair.text);copy.textContent='Copied'}
   catch{
     const range=document.createRange()
     range.selectNodeContents(aid.reply)
     const sel=getSelection();sel.removeAllRanges();sel.addRange(range)
     copy.textContent='Selected · copy manually'
   }
   setTimeout(()=>copy.textContent='Copy reply',2200)
 })
 if(!full)row.append(copy)
 const {key}=aid
 if(key==='studio'||key==='angles'){
   const idea=key==='angles'
   const use=text=>()=>aid.use(text)
   if(pair.text.length<=(idea?2400:700))row.append(button(idea?'Explore reply ↓':'Draft from reply ↓',use(pair.text)))
   if(!pair.sample&&pair.prompt!==$(idea?'brief':'request').value)row.append(button('Use my words ↓',use(pair.prompt)))
   row.append(button(idea?'See directions ↓':'View brief ↓',aid.jump))
 }else if(key==='blood'){
   if(pair.cells&&!pair.cells.every((v,i)=>v===$('idea-'+Math.floor(i/3)+'-'+i%3).value))row.append(button('Use both ideas ↓',()=>aid.use('',pair.cells)))
   else if(!pair.cells&&pair.text.length<=300)row.append(button('Use as ending B ↓',()=>{
     const next=[...document.querySelectorAll('#compare-form textarea')].map(t=>t.value)
     next[5]=pair.text
     aid.use('',next)
   }))
   row.append(button('See comparison ↓',aid.jump))
 }else if(key==='batch'||key==='teach'){
   const teach=key==='teach'
   row.append(button(teach?'See method ↓':'See checks ↓',()=>{
     if(chat.open)close()
     if($(key).hidden)$(key+'-tab').click()
     const msg=$(teach?'method-msg':'csv-msg')
     const dest=msg.textContent?msg:$(teach?'training':'checker')
     dest.scrollIntoView({block:'center'})
   }))
 }else if(pair.text.length<=700)row.append(button('Draft this ↗',()=>{if(chat.open)close();window.openFmpStudio(pair.text,0,true)}))
 return row
}
function installAid(key){
 const [title]=cases[key]
 const panel=el('div','aid-panel'),top=el('div','aid-top'),box=el('form','aid-form')
 const reply=el('div','aid-reply'),status=el('div','aid-status')
 const field=el('textarea','aid-input'),line=el('div','aid-line')
 const send=button('',null),suggest=button(prompts[key],()=>submit(true))
 const stop=button('Stop',()=>session.stop(!session.state.loaded))
 const aid={key,field,reply,send,suggest,stop,status,item:null}
 const open=button('Full chat ↗',()=>{
   toolHelp[key]?.check()
   const item=conversation()
   if(field.value.trim()&&!item.draft&&!(item===current&&input.value.trim())){
     if(item===current)input.value=field.value
     else item.draft=field.value
     field.value=''
   }
   switchTo(item);show()
 })
 open.className='tool-aid'
 open.setAttribute('aria-label','Open AI Studio · '+title)
 const heading=el('b','speaker','Experimental AI')
 suggest.className='aid-suggest';stop.className='aid-stop';stop.hidden=true
 top.append(heading,suggest,stop,open)
 field.rows=1;field.maxLength=700;field.id='ask-'+key
 field.setAttribute('aria-label','Ask FMP · '+title)
 field.placeholder='Ask here…'
 box.autocomplete='off'
 send.onclick=()=>box.requestSubmit();send.className='aid-send';send.setAttribute('aria-label','Send question here')
 send.append($('send').firstElementChild.cloneNode(true))
 line.append(field,send);box.append(line)
 voice?.attach(field,send)
 status.setAttribute('role','status')
 reply.setAttribute('aria-label','FMP answer');reply.hidden=true
 panel.append(top,reply,status,box)
 const target=key==='install'?one('.install>div'):key==='ideas'?one('.cue-sheet'):$(key).querySelector('.questions')||$(key)
 const help=el('details','optional-help')
 help.append(el('summary','',key==='batch'?'Help me check these files':key==='teach'?'Explain the cleanup rule':'Ask FMP about this step'),panel)
 target.append(help)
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
     if(key==='studio'&&$('request').value.trim()&&!$('part-0').value)return window.openFmpStudio($('request').value,undefined,true)
     if(key==='angles'&&$('brief').value.trim()){
       $('brief-form').requestSubmit()
       return $('brief-form').scrollIntoView({block:'center'})
     }
     if(key==='blood'&&one('#compare-form textarea').value.trim()){
       $('compare-form').requestSubmit()
       return $('compare-result').scrollIntoView({block:'center'})
     }
     field.focus();status.textContent='Type a question or tap the mic.';return
   }
   const action=!sample&&aid.prepare?aid.prepare(question):{}
   if(!action)return
   if(!sample&&toolHelp[key]?.receive){
     const result=toolHelp[key].receive(field.value)
     if(result===false)return
     if(result?.error){status.textContent=result.error;return}
     if(result){question=result;action.routed=true}
   }
   toolHelp[key]?.check()
   const item=conversation()
   if((sample||action.routed)&&key==='teach')action.explain=toolHelp.teach.explainMethod()
   if((sample||action.routed)&&key==='batch')action.explain=toolHelp.batch.explainMatch()
   if(sample)question=item.ctx.detail?item.ctx.question:prompts[key]
   if(!sample){field.value='';aid.refreshLabel?.()}
   box.querySelector('.voice-note span')?.replaceChildren()
   if(!aid.linked&&!toolHelp[key])field.placeholder='Ask a follow-up…'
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
   if(!aid.linked&&!toolHelp[key])field.placeholder='Ask here…'
   aid.refreshLabel?.()
 }
 const invalidate=()=>{
   if(aid.writing?.())return
   if(aid.item&&aid.item.ctx.detail!==contextFor(key).detail)aid.reset()
 }
 if(toolHelp[key]){
   field.placeholder=key==='batch'?'Ask or paste CSV…':'Try “sort my list”…'
   field.addEventListener('paste',e=>{
     const text=e.clipboardData?.getData('text/plain')
     if(!text||field.value.length-field.selectionEnd+field.selectionStart+text.length<=field.maxLength)return
     e.preventDefault()
     status.textContent=key==='batch'?'That table is longer than the chat box. Paste it below in Expected or Returned.':'Use the list fields below for longer examples.'
   })
   const helper=toolHelp[key]
   const tray=el('div','aid-tray'),fact=el('div','aid-fact')
   const random=button('Shuffle example',()=>{
     const name=helper.shuffle()
     if(!name)return
     scenario=name
     refresh()
   })
   random.className='aid-shuffle'
   const dice=one('#spark svg').cloneNode(true)
   random.prepend(dice)
   const near=button('',()=>{
     help.open=true
     submit(true)
     panel.scrollIntoView({block:'center'})
     if(matchMedia('(pointer:fine)').matches)field.focus({preventScroll:true})
   })
   let scenario=''
   const message=$(key==='teach'?'method-msg':'csv-msg')
   near.className='aid-near'
   message.after(near)
   panel.classList.add('aid-check')
   fact.setAttribute('role','status')
   tray.append(suggest,random)
   panel.insertBefore(tray,reply)
   tray.append(fact)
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
 }else if(['studio','angles','blood'].includes(key)){
   linkTool(aid,panel)
   target.addEventListener('input',e=>{if(!panel.contains(e.target)&&!aid.writing())aid.reset()})
   target.addEventListener('click',e=>{if(e.target.closest('button')&&!panel.contains(e.target))requestAnimationFrame(invalidate)})
   const data=$(cases[key][3])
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
 $('back-to-chat').hidden=true
 document.documentElement.classList.remove('from-studio')
 indicateModel()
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
 if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true})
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
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!chat.animate){close();return}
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
$('back-to-chat').onclick=show
$('explain-trial').onclick=()=>launch('Explain trial '+$('race-picker').value+' against Superpowers.')
$('explain-trial').hidden=$('race-widget').hidden
$('ask-plan').onclick=()=>launch('Explain my current team plan.')
function indicateModel(){
 const mode=$('chat-mode').value==='detail'?'1.2B':'350M'
 $('source-info').textContent='FMP checks orders and plans in this tab. Liquid LFM2.5 '+mode+' writes suggestions on your device. Review its answers.'
}
$('model-size').addEventListener('change',indicateModel)
one('#links a[href="#chat"]').onclick=e=>{e.preventDefault();show()}
$('ask-about-orders').onclick=()=>launch('Explain the sample delivery check.')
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
function noSpendRequest(prompt){
 return /\b(?:no (?:added |extra )?(?:budget|expense|cost|spending|money)|without (?:a budget|spending|paying)|at (?:zero|no) cost|for free|zero[- ](?:budget|cost))\b|[$£€]\s?0(?![.,\d])/i.test(prompt)&&!/\b(?:deposits?|discounts?|prices?|charges?|paid|payments?|fees?)\b|[$£€]\s?[1-9]/i.test(prompt)
}
function addsCharge(text){
 const s=text.replace(/\b(?:no|without|avoid|never ask for|do not ask for|don't offer) (?:an? |any )?(?:deposits?|fees?|discounts?|payments?)\b/gi,'')
 return /[$£€]\s?(?:[1-9]\d*|0[.,]\d*[1-9])|\b[1-9]\d*\s?(?:dollars?|euros?|pounds?|% off)|\b(?:charg(?:e|ing) (?:for|clients|customers)|(?:deposit|payment|discount|fee|gift card|cash reward|paid ad|prize voucher)s?)\b/i.test(s)
}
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
 const into=button('Draft this ↗',()=>{
   close();window.openFmpStudio(pair.text,0,true)
 })
 if(pair.text.length<=700)a.append(copy,into)
 else a.append(copy,button('Shorten',()=>launch('Summarize your previous answer in 50 words as a brief.',null,true)))
 a.append(button('Try again',()=>launch(pair.prompt,null,true)))
 row.append(a)
 if(current.aid?.use||toolHelp[current.aid?.key])row.append(shortcuts(current.aid,pair,true))
 else if(!current.ctx&&pair.text.length<=2400)a.append(button('Explore reply ↗',()=>{
   const tool=aids.find(a=>a.key==='angles')
   tool.use(pair.text)
 }))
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
   if(pair.check){
     const key={'Recorded trial':'timings','Team planner':'planner','File comparison':'batch','Sample delivery':'batch','Product guide':'top'}[pair.check]
     if(key)row.append(button(key==='timings'?'Choose another trial →':pair.check==='Sample delivery'?'See sample delivery ↗':key==='planner'?'Change the team plan ↗':key==='batch'?'Open file checker ↗':'Open homepage ↗',()=>visit(key)))
   }else if(pair.text)actions(row,pair)
   else row.append(button('Retry',()=>launch(pair.prompt,null,true)))
 }
 if(item.pending){const {row,part}=line(item.pending);item.inFlight={row,part};part.textContent=item.preview||'Preparing a reply…'}
 const empty=!item.pairs.length&&!item.pending
 $('desk').classList.toggle('empty',empty)
 $('wipe').hidden=empty||item===running
 const ctx=item.ctx
 $('context-title').textContent=ctx?.title||'What needs a second look?'
 $('context-copy').textContent=ctx?ctx.info+(ctx.detail?' The current example is attached in this tab.':''):'Check a delivery, plan a handoff or bring a rough idea. FMP checks the details. The AI helps you put them into words.'
 $('starters').replaceChildren()
 if(ctx){
   const b=button(ctx.question,()=>launch(ctx.question,null,true))
   b.className='ctx-ask';$('starters').append(b)
 }else for(const [category,title,q] of [
   ['Orders','Check the sample','Explain the sample delivery check.'],
   ['Team','Can we split it?','Explain my current team plan.'],
   ['Creative','Test an idea',scenes[0][2]],
   ['FMP','How does it work?','What is FMP and what is Blood?']
 ]){
   const b=button(title,()=>launch(q,null,true))
   b.prepend(el('small','',category));b.title=q
   $('starters').append(b)
 }
 input.placeholder=empty?'What are you working on?':'Ask a follow-up…'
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
 for(const aid of aids){
   const live=!!running&&aid.item===running
   aid.send.disabled=aid.suggest.disabled=!!running||state.busy||!!aid.reading
   if(aid.near)aid.near.disabled=aid.send.disabled
   if(aid.fill)aid.fill.disabled=aid.send.disabled
   aid.stop.hidden=!live
   if(live&&!running.preview)aid.reply.textContent=['loading','checking','starting'].includes(state.state)?$('ai-state').textContent:'Preparing a reply…'
 }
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
 let cue=null
 const turns=standalone?[]:item.pairs.filter(p=>p.text).slice(-2).flatMap(p=>[{role:'user',content:p.prompt},{role:'assistant',content:p.text}])
 running=item;item.pending=question;item.preview=''
 chats=[item,...chats.filter(x=>x!==item)]
 if(item===current)switchTo(item)
 else{recent();controls()}
 const snapshot=item.ctx
 let checked=''
 const context=[]
 if(/\b(fmp|first motion protocol|blood engine)\b/i.test(question))context.push(facts)
 if(snapshot&&!action.entered)context.push(snapshot.info)
 if(/\b(invitation|invite|announcement|flyer)\b/i.test(question))
   context.push('Write only the requested message. Keep the exact event name. Omit unknown times, locations and themes.')
 const noSpend=!action.pair&&!action.explain&&noSpendRequest(question)
 const stream=text=>{
   if(action.explain||noSpend)return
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
   if(text&&checked)message=[message,'FMP check · '+checked].filter(Boolean).join(' · ')
   if(text&&!checked&&noSpend&&addsCharge(text)){
     text='FMP flagged a possible cost in the draft and held it back. What can you use for free? Try naming a resource you already have, such as a mailing list.'
     message='No-budget check'
   }
   if(text&&!checked)message=[message,action.pair?'AI suggestion':cue?.startsWith('FMP entry')?'AI suggestion · Guided by FMP':'AI suggestion',checkDetails(text,[question,...item.pairs.map(p=>p.prompt)].join(' '))].filter(Boolean).join(' ')
   if(action.pair&&cells){
     if(item.aid&&action.finish(cells))item.ctx=contextFor('blood')
     else message='The comparison changed. Use both ideas to apply this suggestion.'
   }
   const pair={prompt:question,text:text||'',message,sample:standalone,cells,check:checked}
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
 // Send advisory guidance, never file rows, to the local text model.
 cue=await window.fmpIntake?.(question).catch(()=>null)
 if(running!==item||item.pending!==question)return
 if(!action.entered&&!action.pair&&!action.explain&&!snapshot){
   const ask=question.trim().toLowerCase()
   const last=item.pairs.at(-1)?.check
   const follow=/^(now|and now|what about now|check again|recheck|is it fixed|what changed|what about after the fix)[?!. ]*$/.test(ask)
   const answer=(source,text)=>{checked=source;done(text,'')}
   const trial=ask.match(/^(?:explain|show|check|compare|what happened (?:in|on)) (?:trial|run|pair) #?(\d{1,3})(?: against superpowers)?[?.! ]*$/)
   if(trial||/^(?:explain|show|check|compare) (?:this|the selected) (?:trial|run|pair)[?.! ]*$/.test(ask)||(follow&&last==='Recorded trial')){
     const n=trial?Number(trial[1]):$('race-picker').valueAsNumber
     const record=$('race-bars').children[n-1]
     if(!record)return done('Choose a trial number from 1 to 46 to read its recorded time.','No matching trial')
     const [a,b,jobs,checks]=record.dataset.us.split(',').map(Number)
     const sec=t=>(t/1000000).toFixed(3)
     answer('Recorded trial','Trial '+n+' used six workers on one Mac for '+jobs+' tasks. FMP took '+sec(a)+' seconds. The Superpowers helpers took '+sec(b)+' seconds. FMP finished '+sec(b-a)+' seconds sooner, with '+checks+' matching checked values. Both sides received the edits in advance. This measures coordination only.')
     return
   }
   if(ask.length<160&&/\bsuperpowers\b/.test(ask)&&/\b(benchmark|test|trials?|timings?|won|faster|beat|compare|comparison|versus|vs|fast|results?)\b/.test(ask)){
     answer('Recorded trial','FMP’s development build finished first in 46 of 46 paired coordination trials against the Superpowers 7.1.0 helpers. The median speed ratio was 1.65× with six workers on one Mac and supplied edits. FMP saved time in planning and review. Superpowers was faster at applying edits and handing off the work. Ask about a trial from 1 to 46 to see its numbers.')
     return
   }
   if((cue?.startsWith('FMP is a skill')&&ask.length<100)||/^(what is (fmp|blood)|how does fmp work)[?!. ]*$/.test(ask)){
     answer('Product guide',cue?.startsWith('FMP is a skill')?cue:facts)
     return
   }
   if(/^(explain|check|show|what|why|how|which|is|did|are|can|tell|do)\b.*\b(sample delivery|sample order[s]?|delivery example|order example)\b/.test(ask)||(follow&&last==='Sample delivery')){
     if(!$('ticket-report').textContent)$('ticket-scan').click()
     const report=$('ticket-report')
     if(report.dataset.state==='clear')answer('Sample delivery','All four sample orders match the corrected records. Each appears once, with the right version and dock. Your own files were left alone.')
     else if(report.dataset.state==='issues')answer('Sample delivery','Four rows came back, but order #003 appears twice and #004 is missing. Order #001 uses an old record and #002 has the wrong dock. Ask for the missing record and confirm which duplicate to keep. Use “Fix & recheck” on the sample to see the corrected result.')
     else answer('Sample delivery','The sample check did not finish. Open Check files and run the example again.')
     return
   }
   if(/^(explain|check|show|what|why|how|which|is|did|are|can|tell|do)\b.*\b(my (current )?(csvs?|orders?|files|delivery)|latest file check|file results?)\b/.test(ask)||(follow&&last==='File comparison')){
     const a=toolHelp.batch.state()
     answer('File comparison',a.kind==='pass'||a.kind==='review'?a.summary:'Open Check orders, enter the expected and returned records, then select Compare files. I can explain the checked result once it’s ready.')
     return
   }
   if(/^(explain|show|read|what|why|how)\b.*\b(my current team plan|team planner|my team plan|planner result)\b/.test(ask)||(follow&&last==='Team planner')){
     answer('Team planner',$('job-times').hidden?'The planner is unavailable. I can’t confirm the timing.':[$('team-choice').textContent+'.',$('team-why').textContent,$('team-gain').textContent+'. This is an estimate. No agents have started.'].join(' '))
     return
   }
 }
 if(cue&&cue.startsWith('FMP entry'))context.push('Planning guidance only. '+cue.slice(0,420))
 if(action.entered&&item.aid?.key==='angles'){
   try{
     const plan=await window.fmpPlan(question)
     context.push('Offer one concrete variation on this idea using this direction: '+(plan.scope==='preserve'?'Change only the requested detail.':plan.question))
   }catch{}
 }
 if(action.entered&&item.aid?.key==='studio')context.push('Rewrite this as one short, clear working brief. Keep the visitor’s constraints.')
 if(!snapshot&&/\b(write|create|imagine|design|brainstorm|suggest|story|film|scene|business|sound)\b/i.test(question)){
   try{
     const plan=await window.fmpPlan(question)
     if(plan.scope==='explore'&&plan.domain!=='general')context.push('Consider silently: '+plan.question)
   }catch{}
 }
 if(noSpend){
   for(let i=0;i<context.length;i++)context[i]=context[i].replace(/Show one sample at the intended price\. Separate interest from allowed, refundable paid orders\./gi,'Show a sample for free. Count real requests to try it.')
   context.unshift('Use existing resources only. Every step must cost zero. Use free actions such as asking existing contacts, collecting replies or scheduling trials. Count actual requests. No gift cards, fees, discounts, rewards or payments.')
 }
 const detail=snapshot?.detail&&!action.entered&&!action.pair?'Reference from the current tool:\n'+snapshot.detail+'\n\nQuestion: ':''
 if(running!==item||item.pending!==question)return
 const request=action.entered?(item.aid?.key==='angles'?'Show me one concrete, surprising way to bring this idea to life in two sentences. Keep the details. ':'Turn this into a clear, usable brief. ')+question:detail+question
 const ok=session.ask({type:'ask',buildPair:!!action.pair,question:request,context:context.join(' '),turns},stream,done)
 if(!ok)done(null,'Finish the current draft first, then retry.')
}
function power({state,percent=0,label,auto,mode}){
 const loading=['loading','checking','starting'].includes(state)
 const mb=mode==='Quick'?'245':'745'
 const caption=state==='idle'?'On demand · ~'+mb+' MB':state==='error'?'Unavailable · Retry by sending':state==='ready'?'Ready on this device':label||mode
 $('start-label').textContent=$('ai-state').textContent=caption
 $('mini-state').textContent=loading?(percent?percent+'%':'~'+mb+' MB'):state==='thinking'?'Writing…':state==='ready'?'Ready':state==='error'?'Retry':'Experimental'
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
Object.keys(cases).forEach(installAid)
protectedAreas=[...document.querySelectorAll('.aid-panel,.aid-near,.tool textarea,.tool input,.tool .actions,.repo-steps,.install .primary,.ticket-actions,.launch-mode,#pick-ending,.draft-tools,#preview-tools,#lens-buttons,.questions > details,footer a,footer button')]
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
