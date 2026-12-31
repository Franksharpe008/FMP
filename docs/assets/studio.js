// First Motion Protocol · Frank Sharpe · MIT
// The model has no tools. Treat every response as text and commit only a complete revision.
(()=>{
'use strict'
const $=id=>document.getElementById(id)
const samples=[
 'A five-second silent film for a bakery that opens only after midnight. Show the surprise from the street.',
 'Test a weekend bike repair business with $30. Find a way to get a paying customer before buying tools.',
 'Design the sound of an empty train station waking up. Use only everyday objects.',
 'Write a tiny story about a tailor who finds a letter in a coat that has never been worn.'
]
const formats={
 motion:[
  ['First frame','One image to open on','Start with one striking visible detail in a close-up. Describe what is in the frame.'],
  ['Movement','What changes in the shot','Continue the shot. Describe what the camera follows and one physical action that changes the scene.'],
  ['Reveal','What the last second gives away','Finish the action from the brief with a visual twist involving a physical object. What exactly does the last frame show?']],
 writing:[
  ['Opening','A detail only this narrator would notice','Write the first line of the story. Begin in the middle of an action with a concrete detail.'],
  ['Turn','The moment the story changes','Continue the story with a discovery that changes what the character wants.'],
  ['Last line','One image to leave behind','Finish the story with a surprising action that changes the meaning of the first line.']],
 business:[
  ['Offer','What someone can buy','Make one specific offer in the seller’s own voice. Name the product, buyer and what they get.'],
  ['First test','One action within your budget','Where and how could I test this offer today with real buyers before I spend the budget? Give one practical action.'],
  ['Decision','An observable sign of demand','Complete this rule with a specific number and a deadline: Only spend money if ___ customers commit to an order by ___.']],
 sound:[
  ['Texture','An everyday sound to start with','Describe a physical object and how to record one distinctive sound for the brief.'],
  ['Change','A new rhythm, space or distance','Describe one audible change in texture or pace, using a practical technique.'],
  ['Silence','What we hear when a layer drops out','Take one sound away. Describe what the listener hears in its place at the end.']],
 visual:[
  ['Subject','One unmistakable silhouette','Name a specific visual subject and give it a surprising shape that fits the brief.'],
  ['Composition','Where the eye travels','Describe the placement, negative space and contrast of the composition.'],
  ['Signature','The detail that stays with you','Add one unexpected, meaningful detail that is visible even at thumbnail size.']],
 interface:[
  ['First view','What the visitor sees first','Describe one concrete object a visitor sees and the decision it helps them make.'],
  ['Action','A single meaningful interaction','Describe exactly what the visitor selects or types and what changes on screen.'],
  ['Feedback','How someone knows it worked','Write specific feedback the interface gives when the action succeeds.']],
 software:[
  ['Input','What the person brings','Define the smallest usable input and provide an example.'],
  ['Operation','What the program does','Describe an implementable first operation on the input and its outcome.'],
  ['Check','A test with an expected result','Give one edge case and the exact result that should pass.']],
 general:[
  ['Idea','An unexpected starting point','Propose one specific imaginative answer to the brief. Name the central idea clearly.'],
  ['How it works','One practical step','Describe the first concrete step in making this idea work.'],
  ['Payoff','A result someone can see','Describe what the person experiences when it works, using one vivid detail.']]
}
const size=$('model-size'),field=$('request'), select=$('format'), status=$('run-status'), controls=[...$('lens-buttons').children]
const note=$('blood-note'), paper=$('paper'), tools=document.querySelector('.draft-tools')
let sample=0,generation=0,lens=0,domain='general',plan,worker,loaded=false,busy=false,active=null,history=[],timer,pending,cacheHint=false
let asking=null, queued=false, powerState='idle', pct=0
const idleMode=()=>size.value==='detail'?'Detailed':'Quick'
let auto=true
try{auto=localStorage.getItem('fmp.autoload')!=='off'}catch{}
function power(state,percent=0,label=''){
 powerState=state;pct=percent
 const info={state,percent,label,auto,mode:idleMode(),drafting:busy,chat:!!asking}
 window.dispatchEvent(new CustomEvent('fmp-power',{detail:info}))
}
function setAuto(value){
 auto=value
 try{localStorage.setItem('fmp.autoload',value?'on':'off')}catch{}
}

let reviseOnly=null
const ideas={
 motion:['Let the shadow move a moment before its owner.','Reveal the whole scene in a reflection.','End where the first frame began, with one tiny change.'],
 writing:['Let a minor character make the deciding choice.','Make a casual remark in the opening matter at the end.','Let the last line be a physical action instead of a thought.'],
 business:['Find a first buyer without paid ads or discounts.','Try one small paid reservation before buying stock.','Show a low-cost test with a person outside my usual circle.'],
 visual:['Leave one detail in color and drain the rest.','Make the empty space form a second image.','Show the subject through a surface that changes its shape.'],
 interface:['Let me see the result before asking for any information.','Make the interaction reversible in one tap.','Replace a long instruction with an example I can edit.'],
 software:['Handle an interrupted run without duplicating work.','Choose an edge case that looks like a success at first.','Find the smallest version that works offline.'],
 sound:['Make the loudest moment happen in silence.','Bring a distant sound so close I can hear its texture.','Turn a noisy object into the quietest element.'],
 general:['Turn the main obstacle into an advantage.','Find the unexpected use for the most ordinary detail.','Give the final choice to the person who usually watches.']
}
let twist=0
$('nudge').onclick=()=>{
 const input=$('change'), prompts=ideas[domain]||ideas.general
 if(busy||input.value&&input.value!==input.dataset.previous)return
 input.value=input.dataset.previous=prompts[twist++%prompts.length]
 input.focus();input.select()
}
$('change').oninput=()=>{$('nudge').hidden=!!$('change').value}

const keep=()=>locks().map((v,i)=>v||(reviseOnly!==null&&reviseOnly!==i))
const detail=$('detail'), detailResult=$('detail-result')
function checkDetail(){
 const phrase=detail.value.trim()
 detailResult.hidden=busy||!active||!phrase
 if(detailResult.hidden)return
 const hits=values().map((v,i)=>window.hasFmpDetail(v,phrase)?formats[domain][i][0]:'').filter(Boolean)
 detailResult.classList.toggle('missing',!hits.length)
 detailResult.textContent=hits.length?'Found “'+phrase+'” in '+hits.join(', ')+'.':
   '“'+phrase+'” is missing. Edit a line or rethink an unlocked section.'
}
detail.oninput=checkDetail
const axes=['idea','structure','mechanism']
const valid=text=>text.length<=300&&/[\p{L}\p{N}]/u.test(text)
const values=()=>lines.map(row=>row.area.value)
const locks=()=>lines.map(row=>row.area.readOnly)
const lines=[0,1,2].map(i=>{
 const row=document.createElement('section')
 row.className='beat'
 row.innerHTML='<div class="print" aria-hidden="true"><svg viewBox="0 0 80 80"></svg></div><div class="words"><label for="part-'+i+'"></label><p></p><textarea id="part-'+i+'" rows="2" maxlength="300" hidden></textarea></div><button type="button" class="pin" aria-pressed="false" hidden><svg aria-hidden="true"><use href="#unlock"/></svg><span>Lock</span></button>'
 const svg=row.querySelector('svg')
 for(let k=0;k<13;k++){
   const shape=document.createElementNS(svg.namespaceURI,i===2?'circle':'rect')
   const attrs=i===0?{x:10+k*4,y:12+k*1.4,width:12,height:56-k*2.8,rx:1,transform:'skewY(-6)'}:i===1?{x:17,y:17,width:46,height:46,rx:7,transform:'rotate('+(k*6)+' 40 40)'}:{cx:40+Math.cos(k*0.45)*10,cy:40+Math.sin(k*0.45)*10,r:18+k*.56}
   for(const [name,n] of Object.entries(attrs))shape.setAttribute(name,n)
   shape.setAttribute('stroke-width',i===0?1.35:1)
   svg.append(shape)
 }
 paper.append(row)
 const area=row.querySelector('textarea'),pin=row.querySelector('button')
 const remix=document.createElement('button')
 remix.type='button';remix.className='remix';remix.hidden=true;remix.textContent='↻ Rethink'
 row.append(remix)
 remix.onclick=()=>{
   if(!active||busy||area.readOnly)return
   if(!field.value.trim()||!values().every(valid))return report('Add a brief and a few words in each part first.',true)
   reviseOnly=i
   $('draft-form').requestSubmit()
 }
 const refs={row,area,pin,remix,label:row.querySelector('label'),hint:row.querySelector('p')}
 pin.onclick=()=>{
   if(busy)return
   if(!area.readOnly&&!valid(area.value)){area.focus();return report('Write something in this section before locking it.',true)}
   setLock(refs,!area.readOnly)
   report(area.readOnly?'Locked. The next pass will keep this wording.':'Unlocked for revision.')
   updateButtons()
 }
 area.oninput=()=>{fit(area);checkDetail();note.hidden=true;$('draft-action').textContent='';report('Edited by you. Run another pass to compare.')}
 return refs
})
function fit(area){
 area.style.height='auto';area.style.height=Math.max(48,area.scrollHeight+3)+'px'
}
function resize(){for(const {area} of lines)if(!area.hidden&&area.offsetWidth)fit(area)}
new ResizeObserver(resize).observe(paper.parentElement)
function setLock({pin,area,row,label},value){
 area.readOnly=value
 pin.setAttribute('aria-pressed',String(value))
 const verb=value?'Unlock':'Lock'
 pin.setAttribute('aria-label',verb+' '+label.textContent)
 pin.querySelector('span').textContent=value?'Locked':'Lock'
 pin.querySelector('use').setAttribute('href',value?'#lock':'#unlock')
 row.classList.toggle('locked',value)
}
function report(text='',bad=false){
 status.textContent=text;status.classList.toggle('problem',bad)
}
function format(){
 if(active)return
 domain=select.value==='auto'?plan?.domain||'general':select.value
 lines.forEach(({hint,label},i)=>{[label.textContent,hint.textContent]=formats[domain][i]})
}
function updateButtons(){
 lines.forEach(({remix,area,label})=>{
   remix.hidden=!active||area.readOnly||busy||!!asking
   remix.setAttribute('aria-label','Rethink only '+label.textContent)
 })
 const all=locks().every(Boolean)
 $('make').disabled=all||busy||!!asking
 $('make').firstChild.textContent=all?'All parts locked':active?'Rewrite unlocked':worker||cacheHint?'Draft with AI':'Load AI & draft'
 $('make').hidden=busy
 $('stop').hidden=!busy
 $('erase').disabled=busy||!!asking
 $('studio-example').hidden=!!active
 $('format').disabled=busy||!!active
 $('change-line').hidden=!active
 $('undo-draft').hidden=!history.length
 size.disabled=busy||!!asking
 $('nudge').disabled=busy
 $('nudge').hidden=!!$('change').value&&$('change').value!==$('change').dataset.previous
 $('weight').textContent=loaded?'Ready on this device':cacheHint?'Model saved in this browser':size.value==='detail'?'741–748 MB on first use':'240–247 MB on first use'
 document.querySelector('.model-note').classList.toggle('loaded',loaded)
}
async function cacheState(){
 try{cacheHint=!!(await caches.keys()).includes('fmp-studio-v1')&&(await (await caches.open('fmp-studio-v1')).keys()).some(r=>r.url.includes(size.value==='detail'?'/LFM2.5-1.2B-':'/LFM2.5-350M-'))}catch{cacheHint=false}
 updateButtons()
}
size.onchange=()=>{unload();cacheHint=false;updateButtons();cacheState();report('Choose Draft with AI to use this mode.')}
function showLens(){
 const preserve=plan?.scope==='preserve'
 $('lenses').hidden=!plan
 if(!plan)return
 $('lens-buttons').hidden=preserve
 if(preserve){lens=0;$('lens-text').textContent='Keep the requested change narrow. Lock anything you want preserved exactly.';return}
 controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(lens===i)))
 $('lens-text').textContent=lens?plan.directions[lens].challenge.split(' Translate the principle')[0]:plan.question
}
async function prepare(){
 const token=++generation
 const brief=field.value.trim()
 plan=null;showLens()
 if(brief)try{
   const next=await window.fmpPlan(brief)
   if(token!==generation)return
   plan=next
 }catch{if(token===generation)report('Open this page over HTTPS in a recent browser to run the creative check.',true)}
 if(token===generation){format();showLens()}
}
function newInput(){
 note.hidden=true;report();$('draft-action').textContent=''
 if(!active)lens=0
 pending=prepare()
}
field.oninput=newInput;select.onchange=format
controls.forEach((b,i)=>b.onclick=()=>{lens=i;showLens()})
$('spark').onclick=()=>{$('seed').value=samples[sample++%samples.length];$('seed').focus()}
$('studio-example').onclick=()=>{field.value=samples[sample++%samples.length];newInput();field.focus()}
function visit(id){
 if(location.hash!=='#'+id)historyURL(id)
 document.getElementById(id+'-tab').click()
 $('lab').scrollIntoView()
}
function historyURL(id){window.history.pushState(null,'','#'+id)}
window.openFmpStudio=brief=>{
 if(!busy&&brief.trim()){
   if(brief.length>700)report('The AI studio accepts up to 700 characters. Shorten the brief in Explore an idea first.',true)
   else if(!active||brief.trim()===field.value.trim()){if(field.value.trim()&&brief.trim()!==field.value.trim()&&!confirm('Replace the current brief in the draft editor?'))return;field.value=brief;newInput()}
   else report('Your existing draft is still here. Use Start over to take in a new brief.',true)
 }
 visit('studio')
 if(!field.value.trim())field.focus({preventScroll:true})
}
$('launch-studio').onsubmit=e=>{e.preventDefault();window.openFmpStudio($('seed').value)}
$('no-model').onclick=()=>{
 const source=$('brief')
 if(field.value&&(!source.value||source.value===field.value)){source.value=field.value;source.dispatchEvent(new Event('input'))}
 else if(field.value&& !confirm('Replace the brief in Explore an idea?'))return
 else if(field.value){source.value=field.value;source.dispatchEvent(new Event('input'))}
 visit('angles')
 if(source.value.trim())$('brief-form').requestSubmit()
 else source.focus({preventScroll:true})
}
function freeze(value){
 busy=value
 checkDetail()
 if(!value)reviseOnly=null
 for(const thing of [field,detail,$('studio-example'),$('change'),$('no-model'),...controls,...tools.children,...lines.flatMap(l=>[l.area,l.pin])])thing.disabled=value
 $('manuscript').setAttribute('aria-busy',String(value))
 $('meter').hidden=!value
 $('progress').removeAttribute('value')
 updateButtons()
}
function paint(parts,flags){
 lines.forEach((line,i)=>{
   const {area,pin,hint,row}=line
   row.classList.remove('writing','finished')
   area.hidden=pin.hidden=!parts
   hint.hidden=!!parts
   area.value=parts?.[i]||''
   setLock(line,!!flags?.[i])
 })
 $('draft-name').textContent=active?'Your draft':'Your first draft'
 $('edition').textContent=active?'Take '+active.number:'3 parts'
 $('draft-hint').textContent=active?'Edit any line. Rethink just one, or lock your favorites and rewrite the rest.':'Write a brief or try an example. Each part can be edited and locked separately.'
 tools.hidden=!active
 checkDetail()
 resize()
}
function unload(){
 clearTimeout(timer)
 worker?.terminate()
 worker=null;loaded=false;queued=false;updateButtons();power('idle')

}
function rollback(msg,bad=true){
 const chat=asking
 asking=null
 const writing=busy
 unload()
 if(!writing){
   if(chat)chat.done(null,msg)
   if(bad)power('error',0,'AI unavailable')
   report(msg,bad);cacheState()
   return
 }
 if(active)paint(active.parts,active.locks)
 else paint()
 freeze(false);report(msg,bad);cacheState();power(bad?'error':'idle')
}
function guard(ms=90000){
 clearTimeout(timer)
 timer=setTimeout(()=>rollback('This took too long. Your work is safe. Retry or use FMP alone.'),ms)
}
$('stop').onclick=()=>rollback('Stopped. Your last complete draft and brief are unchanged.',false)
$('erase').onclick=async()=>{
 setAuto(false);window.FMPVoice?.unload();unload();cacheHint=false
 try{await Promise.all(['fmp-studio-v1','fmp-voice-v1'].map(k=>caches.delete(k)));report('Model unloaded and its saved files removed. Your draft is still here.')}
 catch{report('AI unloaded. This browser does not allow access to the model cache.',true)}
 updateButtons()
}
function compare(prior,parts,flags){
 const total=flags.filter(Boolean).length
 const normalized=parts.map(x=>x.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''))
 const duplicate=new Set(normalized).size<3
 if(prior&&flags.some((keep,i)=>keep&&parts[i]!==prior[i]))throw Error('lock')
 const row=window.reviewFmpDraft(prior,parts,flags)
 const repeated=row.issues[0]?.shared.map(k=>formats[domain][axes.indexOf(k)][0].toLowerCase())
 const summary=duplicate?'Two sections have identical wording. Unlock one and try a new direction.':!prior?'First take. Blood will compare wording when you rewrite.':
   repeated?.length?'Blood flagged similar wording in '+repeated.join(' and ')+'. Try another direction.':
   total>=2?'One new section. Blood needs two unlocked sections to compare patterns.':
   'Blood found no repeated pair among the unlocked sections.'
 note.textContent=reviseOnly!==null?'Only '+formats[domain][reviseOnly][0].toLowerCase()+' selected. Both other parts stayed exactly as written.'+(duplicate?' Check repeated wording.':''):(total?total+(total===1?' locked section kept exactly. ':' locked sections kept exactly. '):'')+summary
 note.classList.toggle('flagged',duplicate||!!repeated?.length);note.hidden=false
}
function startWorker(){
 if(worker)return
 try{
   guard()
   power('loading',0,'Preparing '+idleMode()+' AI')
   const current=new Worker('assets/studio-worker.js?v=54',{type:'module'})
   worker=current
   current.onmessage=event=>{if(worker===current)receive(event)}
   current.onerror=()=>{if(worker===current)rollback('This browser couldn’t start the AI. Use the built-in tools or retry.')}
   current.postMessage({type:'load',size:size.value})
   updateButtons()
 }catch{rollback('This device couldn’t start local AI. The other tools still work.')}
}
function beginChat(){
 guard()
 power('thinking',100,'Writing a reply')
 worker.postMessage(asking.input)
}
function finishChat(text,message,cells){
 clearTimeout(timer)
 const chat=asking;asking=null
 updateButtons();power('ready',100,'Ready on this device')
 chat?.done(text,message,cells)
}
function run(){
 queued=false
 power('thinking',100,'Drafting')
 $('progress').removeAttribute('value')
 worker.postMessage({type:'draft',parts:active?.parts||['','',''],locks:keep(),
   brief:field.value.trim(),detail:detail.value.trim(),labels:formats[domain].map(x=>x[0]),aims:formats[domain].map(x=>x[2]),
   domain,angle:$('lens-text').textContent,change:active?$('change').value.trim():''})
}
function receive({data:d}){
 if(d.phase==='reply'){guard();asking?.stream(d.text);return}
 if(d.phase==='answered')return finishChat(d.text,d.cut?'Reply reached the length limit. Ask a follow-up to continue.':d.text?'':'Try asking in fewer words.',d.cells)
 if(d.phase==='long-question')return finishChat(null,'Shorten this question and try again.')
 if(d.phase==='ready'){
   clearTimeout(timer);loaded=true;updateButtons()
   power('ready',100,'Ready on this device')
   if(!busy&&status.classList.contains('problem')&&/model|local AI|device/.test(status.textContent))report()
   if(asking)beginChat()
   else if(queued){guard();run()}
   return
 }
 guard()
 if(d.phase==='progress')power('loading',d.percent,(d.saved?'Reading saved AI':'Loading AI')+' · '+Math.floor(d.bytes/1e6)+' / '+Math.ceil(d.total/1e6)+' MB')
 if(d.phase==='checking')power('checking',pct,'Verifying files')
 if(d.phase==='starting')power('starting',100,'Starting AI')
 if(!busy&&d.phase!=='failed')return
 const i=d.i
 switch(d.phase){
 case 'progress':
   $('progress').value=d.percent
   report((d.saved?'Reading saved files':'Downloading')+' · '+Math.floor(d.bytes/1e6)+' of '+Math.ceil(d.total/1e6)+' MB')
   break
 case 'checking': report('Checking the downloaded file…');break
 case 'starting': report('Starting the studio on this device…');break

 case 'retry':report(d.missing?'Looking for a way to keep your detail…':'Trying a different take…');break
 case 'part':{
   const {hint,area,row}=lines[i]
   area.hidden=false;area.value='';hint.hidden=true;row.classList.add('writing')
   report('Writing '+formats[domain][i][0].toLowerCase()+'…')
   break
 }
 case 'words':case 'written':{
   const {area,row}=lines[i];area.value=d.text;fit(area)
   if(d.phase==='written'){row.classList.remove('writing');row.classList.add('finished')}
   break
 }
 case 'complete':{
   clearTimeout(timer)
   const flags=locks()
   try{
     if(!d.parts.every(valid))throw Error()
     compare(active?.parts,d.parts,keep())
   }catch{return rollback('The draft could not be verified. Your previous work is unchanged. Try again.',true)}
   if(active){history.push(active);if(history.length>10)history.shift()}
   active={parts:d.parts,locks:flags,number:(active?.number||0)+1,brief:field.value,detail:detail.value,domain,lens}
   $('change').value=''
   paint(active.parts,flags);freeze(false);power('ready',100,'Ready on this device')
   report('Draft ready. '+plan.verification)
   if(!$('studio').hidden&&matchMedia('(max-width:800px)').matches&&$('draft-form').getBoundingClientRect().bottom>innerHeight*0.5)$('manuscript').scrollIntoView({block:'start'})
   break
 }
 case 'failed':
   rollback(({network:'Couldn’t load the model files. Check your connection or use FMP alone.',integrity:'A file failed verification. Retry to fetch a clean copy.',length:'The draft is too long for this model. Shorten the brief or revision.',short:'A line ran past the limit. Try a shorter request.',empty:'The model returned an empty line. Try again.'})[d.why]||'Couldn’t run the model on this device. Close other tabs or use FMP alone.')
 }
}
$('draft-form').onsubmit=async e=>{
 e.preventDefault()
 if(asking)return report('Finish or stop the current reply in Ask FMP first.',true)
 if(busy||locks().every(Boolean))return
 if(!field.value.trim()){field.focus();return report('Add a short brief first.',true)}
 if(active&&!values().every(valid))return report('Give each part a few words before rewriting.',true)
 if(active){active.parts=values();active.locks=locks()}
 note.hidden=true;$('draft-action').textContent=''
 freeze(true);report('Checking the brief…')
 await pending
 if(!busy)return
 if(!plan){freeze(false);return report('Unable to prepare the brief. Try the HTTPS site in a recent browser.',true)}
 guard()
 if(loaded)return run()
 queued=true
 report('Your draft will start as soon as AI is ready.')
 startWorker()
}
function background(){
 const c=navigator.connection
 const hold=location.protocol==='file:'||!auto||!navigator.onLine||c?.saveData||c?.type==='cellular'||/2g|3g/.test(c?.effectiveType||'')||
   navigator.deviceMemory<4||matchMedia('(prefers-reduced-data: reduce)').matches
 if(worker)return
 if(hold){power('idle',0,'Load when needed');return}
 if(document.hidden){
   document.addEventListener('visibilitychange',()=>{if(!worker&&auto&&!document.hidden)background()},{once:true})
   return
 }
 window.FMPVoice?.warm()
 if(!worker)startWorker()
}
window.fmpSession={
 background,
 ask(input,stream,done){
   if(asking||busy)return false
   asking={input,stream,done}
   updateButtons()
   if(loaded)beginChat();else startWorker()
   return true
 },
 stop(manual=false){
   if(manual){setAuto(false);window.FMPVoice?.unload()}
   if(busy||asking)rollback('Stopped. Your work is still here.',false)
   else{unload();report('AI stopped. You can load it again when you need it.')}
 },
 auto(value){setAuto(value);if(value)window.FMPVoice?.warm();if(!value)this.stop(true);else if(!worker)startWorker();else power(powerState,pct,loaded?'Ready on this device':'Loading AI')},
 get state(){return {auto,loaded,busy,chat:!!asking,mode:idleMode(),state:powerState}}
}
function draftText(){return values().map((v,i)=>formats[domain][i][0]+'\n'+v).join('\n\n')}
$('copy-draft').onclick=async()=>{
 try{await navigator.clipboard.writeText(draftText());$('draft-action').textContent='Draft copied.'}
 catch{$('draft-action').textContent='Clipboard unavailable. Select the text or save it as a file.'}
}
$('save-draft').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([draftText()+'\n'],{type:'text/plain;charset=utf-8'}))
 a.download='fmp-draft-'+active.number+'.txt'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('undo-draft').onclick=()=>{
 if(!history.length)return
 active=history.pop();field.value=active.brief;detail.value=active.detail;domain=active.domain;lens=active.lens
 paint(active.parts,active.locks);newInput();updateButtons();report('Previous draft restored.')
}
$('clear-draft').onclick=()=>{
 if(!confirm('Clear this draft, its earlier takes and the brief?'))return
 active=null;history=[];detail.value=field.value=$('seed').value=$('change').value=''
 select.value='auto';paint();newInput();updateButtons();field.focus()
}
newInput();cacheState()
})()
