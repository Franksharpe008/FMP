// First Motion Protocol · Frank Sharpe · MIT
// The model has no tools. Treat every response as text and commit only a complete revision.
(()=>{
'use strict'
const $=id=>document.getElementById(id)
const {bank,sample,shuffle,domainFor,treatments}=window.fmpIdeas
const {studio:rules}=bank
const mask=(...flags)=>flags.reduce((n,v,i)=>v?n|1<<i:n,0)
const formats=Object.fromEntries(bank.formats.map(f=>[f.key,f]))
const steps=()=>formats[domain].steps
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),phone=matchMedia('(max-width:800px)')
const topOf=el=>el.scrollIntoView({block:'start'})
const center=el=>el.scrollIntoView({block:'center'})
const size=$('model-size'),field=$('request'), select=$('format'), status=$('run-status'), controls=[...$('lens-buttons').children]
const note=$('blood-note'), paper=$('paper'), tools=document.querySelector('.draft-tools')
const studio=$('studio'),form=$('draft-form'),manuscript=$('manuscript'),progress=$('progress')
const lensText=$('lens-text'),lenses=$('lenses'),title=$('draft-name'),hintText=$('draft-hint')
const change=$('change'),nudge=$('nudge'),action=$('draft-action')
const committed=()=>studio.dispatchEvent(new Event('draft-committed'))
let generation=0,lens=0,domain='general',plan,worker,loaded=false,busy=false,active=null,history=[],timer,pending,cacheHint=false
let asking=null, queued=false, powerState='idle', pct=0
const idleMode=()=>size.selectedOptions[0].textContent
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

let reviseOnly=null,twist=0
const customChange=()=>!!change.value&&change.value!==change.dataset.previous
nudge.onclick=()=>{
 const prompts=(formats[domain]||formats.general).ideas
 if(busy||customChange())return
 change.value=change.dataset.previous=prompts[twist++%prompts.length]
 change.focus();change.select()
}
change.oninput=()=>{nudge.hidden=!!change.value}

const detail=$('detail'), detailResult=$('detail-result')
function checkDetail(){
 const phrase=detail.value.trim()
 detailResult.hidden=busy||!active||!phrase
 if(detailResult.hidden)return
 const hits=values().map((v,i)=>window.hasFmpDetail(v,phrase)?steps()[i][0]:'').filter(Boolean)
 detailResult.classList.toggle('missing',!hits.length)
 detailResult.textContent=hits.length?'Found “'+phrase+'” in '+hits.join(', ')+'.':
   '“'+phrase+'” is missing. Edit a line or rethink an unlocked section.'
}
detail.oninput=checkDetail
const axes=['idea','structure','mechanism']
const template=paper.firstChild.content.firstChild
paper.replaceChildren()
const limit=template.querySelector('textarea').maxLength
const valid=text=>text.length<=limit&&/[\p{L}\p{N}]/u.test(text)
const values=()=>lines.map(row=>row.area.value)
const locks=()=>lines.map(row=>row.area.readOnly)
const lines=axes.map((_,i)=>{
 const row=template.cloneNode(true)
 const find=tag=>row.querySelector(tag)
 const svg=find('svg'),area=find('textarea'),label=find('label'),pin=find('.pin'),remix=find('.remix')
 label.htmlFor=area.id='part-'+i
 for(let k=0;k<13;k++){
   const shape=document.createElementNS(svg.namespaceURI,i===2?'circle':'rect')
   const attrs=i===0?{x:10+k*4,y:12+k*1.4,width:12,height:56-k*2.8,rx:1,transform:'skewY(-6)'}:i===1?{x:17,y:17,width:46,height:46,rx:7,transform:'rotate('+(k*6)+' 40 40)'}:{cx:40+Math.cos(k*0.45)*10,cy:40+Math.sin(k*0.45)*10,r:18+k*.56}
   for(const [name,n] of Object.entries(attrs))shape.setAttribute(name,n)
   shape.setAttribute('stroke-width',i===0?1.35:1)
   svg.append(shape)
 }
 paper.append(row)
 remix.onclick=()=>{
   if(!active||busy||area.readOnly)return
   if(!field.value.trim()||!values().every(valid))return report('Add a brief and a few words in each part first.',true)
   reviseOnly=i
   form.requestSubmit()
 }
 const refs={row,area,pin,remix,label,hint:find('p')}
 pin.onclick=()=>{
   if(busy)return
   if(!area.readOnly&&!valid(area.value)){area.focus();return report('Write something in this section before locking it.',true)}
   setLock(refs,!area.readOnly);showLens()
   report(area.readOnly?'Locked. The next pass will keep this wording.':'Unlocked for revision.')
   updateButtons()
 }
 area.oninput=()=>{fit(area);checkDetail();note.hidden=true;action.textContent='';report('Edited by you. Run another pass to compare.')}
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
 domain=select.value==='auto'?domainFor(field.value,plan):select.value
 lines.forEach(({hint,label},i)=>{[label.textContent,hint.textContent]=steps()[i]})
}
const locked=()=>lines.every(l=>l.area.readOnly)
const make=$('make')
function updateButtons(){
 const state=1<<mask(active,busy,asking),all=locked()
 for(const [id,bits] of Object.entries(rules.disable))$(id).disabled=!!(state&bits)
 for(const [id,bits] of Object.entries(rules.hide))$(id).hidden=!!(state&bits)
 for(const {remix,area,label} of lines){
   remix.hidden=!active||area.readOnly||size.disabled
   remix.setAttribute('aria-label','Rethink only '+label.textContent)
 }
 make.disabled=all||size.disabled
 make.firstChild.textContent=rules.actions[rules.action[mask(worker||cacheHint,active,all)]]
 $('undo-draft').hidden=!history.length
 nudge.hidden=customChange()
 $('weight').textContent=rules.weights[rules.weight[mask(size.value==='detail',cacheHint,loaded)]]
 size.parentNode.classList.toggle('loaded',loaded)
}
async function cacheState(){
 try{cacheHint=!!(await caches.keys()).includes('fmp-studio-v1')&&(await (await caches.open('fmp-studio-v1')).keys()).some(r=>r.url.includes(size.value==='detail'?'/LFM2.5-1.2B-':'/LFM2.5-350M-'))}catch{cacheHint=false}
 updateButtons()
}
size.onchange=()=>{unload();cacheHint=false;updateButtons();cacheState();report('Choose Draft with AI to use this mode.')}
let route=null,preview=0
const previews=$('preview-tools'),initialHint=hintText.textContent
function caption(tag,text){
 const el=document.createElement(tag)
 el.textContent=text;lensText.append(el)
}
function showLens(){
 const preserve=plan?.scope==='preserve'
 lenses.hidden=!plan
 $('lens-buttons').hidden=preserve
 if(preserve)lens=0
 route=plan?treatments(field.value,plan,domain)[lens]:null
 controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(lens===i)))
 preview=rules.preview[mask(active,active?.starter,route?.ready,lens===active?.lens)]
 lensText.textContent=preserve?'Keep this edit narrow. Lock any wording you want to leave intact.':''
 if(route){
   caption('strong',route.title)
   lensText.append(route.hint)
   if(active)caption('small',rules.advice[locked()?0:preview===3?1:2])
 }
 previews.hidden=busy||!!active||!route
 $('edit-take').hidden=!route?.ready
 $('copy-take').textContent=route?.ready?'Copy version':'Copy brief & outline'
 if(active){
   if(preview===3&&!busy)title.textContent=route.title
   return
 }
 if(busy)return
 title.textContent=route?.title||'Your first draft'
 $('edition').textContent=route?.name||'3 parts'
 hintText.textContent=!route?initialHint:route.ready?'Example · Edit this version or draft a new one with AI.':'Outline for “'+route.anchor+'”'
 lines.forEach(({hint},i)=>{hint.textContent=route?.parts[i]||steps()[i][1]})
}
function choose(i){
 lens=i
 showLens()
 action.textContent=''
 if(!reduced.matches){
   const items=active?[lensText]:[lensText,...lines.map(l=>l.row)]
   items.forEach((item,n)=>item.animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:240,delay:n*36}))
 }
 if(preview===4&&active.brief===field.value&&!locked()){
   loadTake()
   if(phone.matches)topOf(manuscript)
 }
 if(!active&&phone.matches&&route)topOf(lenses)
}
function untouched(){
 return active?.starter&&active.brief===field.value&&!locks().some(Boolean)&&!detail.value&&!change.value&&
   values().every((v,i)=>v===active.original[i])&&history.every(h=>h.starter&&h.parts.every((t,i)=>t===h.original[i]))
}
function snapshot(flags=locks()){
 if(active){active.parts=values();active.locks=flags}
 return flags
}
function commit(parts,flags,example){
 if(active){history.push(active);if(history.length>10)history.shift()}
 active={parts,locks:flags,number:(active?.number||0)+1,brief:field.value,detail:detail.value,domain,lens,...example}
 paint(parts,flags)
}
function loadTake(parts=route?.parts,starter=true){
 if(busy||!parts)return
 const flags=snapshot()
 commit(parts.map((part,i)=>flags[i]?active.parts[i]:part),flags,{original:parts.slice(),starter})
 updateButtons();showLens();committed()
 title.textContent=starter&&route?route.title:'Your draft'
 hintText.textContent=(starter?'Editable example. ':'')+'Change any line or lock it to keep those exact words.'
 report(history.length?'Updated unlocked parts. Previous draft takes you back.':'Edit the draft below or use AI for another take.')
 if(!reduced.matches)
   lines.forEach(({row},i)=>{if(!flags[i])row.animate([{backgroundColor:'#ff6c3029'},{backgroundColor:'transparent'}],{duration:740})})
}
$('edit-take').onclick=()=>{
 if(busy||preview!==1)return
 loadTake()
 topOf(manuscript)
}
function draftText(parts=values(),ready=true){
 if(ready&&field.value.trim()===bank.letter)return parts[0]+'\n'+parts.slice(1).join(' ')
 return parts.map((v,i)=>steps()[i][0]+'\n'+v).join('\n\n')
}
async function copy(text,success,failure){
 try{await navigator.clipboard.writeText(text);action.textContent=success}
 catch{action.textContent=failure}
}
$('copy-take').onclick=async()=>{
 if(!route||busy||active)return
 const {parts,ready,name,title,hint}=route
 const lead=ready?'':field.value.trim()+'\n\n'+name+' · '+title+'\n'+hint+'\n\n'
 await copy(lead+draftText(parts,ready),'Copied.','Select the text to copy it.')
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
function newInput(direction){
 note.hidden=true;report();action.textContent=''
 if(!active)lens=Number.isInteger(direction)?direction:0
 pending=prepare()
}
field.oninput=newInput;select.onchange=()=>{format();showLens()}
controls.forEach((b,i)=>b.onclick=()=>choose(i))
$('studio-example').onclick=()=>window.openFmpStudio(shuffle(field.value),0,true)
function visit(id){
 if(location.hash!=='#'+id)window.history.pushState(null,'','#'+id)
 $(id+'-tab').click()
 $('lab').scrollIntoView()
}
function rejectBrief(reason){
 report(reason,true);visit('studio');center(status)
}
// One handoff for the homepage, scenarios, Explore, comparisons and chat.
window.openFmpStudio=async(brief,direction,make=false,parts=null)=>{
 const selected=Number.isInteger(direction)
 if(busy)return rejectBrief('Wait for the draft or stop it before switching ideas.')
 if(!brief.trim()){visit('studio');field.focus();return}
 if(brief.length>field.maxLength)return rejectBrief('Shorten the idea to 700 characters for the draft editor.')
 const old=field.value.trim(),different=brief.trim()!==old
 const edited=active?!untouched():old&&!sample(field.value)
 const replace=rules.replace[mask(active,different,parts,edited)]
 if(rules.ask[replace]&&!confirm(rules.ask[replace]))return
 if(replace===1||replace===2){
   active=null;history=[];paint()
   detail.value=change.value=''
 }
 if(!active){
  if(different||parts||selected)select.value=parts?'motion':'auto'
  if(different&&!sample(field.value))detail.value=''
 }
 field.value=brief
 if(selected&&active)lens=direction
 newInput(direction);updateButtons()
 committed()
 visit('studio')
 const ticket=generation
 await pending
 if(ticket!==generation||studio.hidden||busy)return
 if(parts)loadTake(parts,false)
 else if(make&&(preview===1||preview===4))loadTake()
 else if(make&&!active&&plan){
   const prompt=rules.prompts[rules.launch[mask(asking,auto,worker,loaded||cacheHint)]]
   if(prompt)report(prompt)
   else form.requestSubmit()
 }
 if(active)topOf(manuscript)
 else center(busy?status:lenses.hidden?field:lenses)
}
$('launch-studio').onsubmit=e=>{e.preventDefault();window.openFmpStudio($('seed').value)}
$('no-model').onclick=()=>{
 const source=$('brief')
 if(field.value){
   if(source.value&&source.value!==field.value&&!confirm('Replace the brief in Explore an idea?'))return
   source.value=field.value;source.dispatchEvent(new Event('input'))
 }
 visit('angles')
 if(source.value.trim())$('brief-form').requestSubmit()
 else source.focus({preventScroll:true})
}
function freeze(value){
 busy=value
 checkDetail()
 if(!value)reviseOnly=null
 showLens()
 for(const thing of [field,detail,$('studio-example'),change,$('no-model'),...controls,...tools.children,...lines.flatMap(l=>[l.area,l.pin])])thing.disabled=value
 manuscript.setAttribute('aria-busy',String(value))
 $('meter').hidden=!value
 progress.removeAttribute('value')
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
 title.textContent=active?'Your draft':'Your first draft'
 $('edition').textContent=active?'Take '+active.number:'3 parts'
 hintText.textContent=active?'Edit any line. Rethink just one, or lock your favorites and rewrite the rest.':initialHint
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
 paint(active?.parts,active?.locks)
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
function compare(prior,parts,flags,notice){
 if(prior&&flags.some((keep,i)=>keep&&parts[i]!==prior[i]))throw Error('lock')
 const row=window.reviewFmpDraft(prior,parts,flags)
 const repeated=row.issues[0]?.shared.map(k=>steps()[axes.indexOf(k)][0].toLowerCase())
 note.textContent=notice.lead&&repeated?.length?notice.lead+repeated.join(' and ')+notice.tail:notice.text
 note.classList.toggle('flagged',notice.duplicate||!!repeated?.length);note.hidden=false
}
function startWorker(){
 if(worker)return
 try{
   guard()
   power('loading',0,'Preparing '+idleMode()+' AI')
   const current=new Worker('assets/studio-worker.js?v=dev21',{type:'module'})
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
const ready=()=>power('ready',100,rules.weights[3])
function finishChat(text,message,cells){
 clearTimeout(timer)
 const chat=asking;asking=null
 updateButtons();ready()
 chat?.done(text,message,cells)
}
function run(){
 queued=false
 power('thinking',100,'Drafting')
 progress.removeAttribute('value')
 worker.postMessage({type:'draft',parts:active?.parts||['','',''],locks:locks(),steps:steps(),
   feedback:{prior:!!active,only:reviseOnly},
   brief:field.value.trim(),detail:detail.value.trim(),
   domain,angle:route?.angle||lensText.textContent,change:active?change.value.trim():''})
}
function receive({data:d}){
 if(d.phase==='reply'){guard();asking?.stream(d.text);return}
 if(d.phase==='answered'||d.phase==='long-question')return finishChat(d.text??null,d.status,d.cells)
 if(d.phase==='ready'){
   clearTimeout(timer);loaded=true;updateButtons()
   ready()
   if(!busy&&status.classList.contains('problem')&&/model|local AI|device/.test(status.textContent))report()
   if(asking)beginChat()
   else if(queued){guard();run()}
   return
 }
 guard()
 if(d.power)power(d.power,d.percent??(d.phase==='checking'?pct:100),d.label)
 if(d.phase==='failed')return rollback(d.status||'Couldn’t load the model files. Check your connection or use FMP alone.')
 if(!busy)return
 const i=d.i
 if(d.phase==='progress')progress.value=d.percent
 if(d.status)report(d.status)
 switch(d.phase){
 case 'part':{
   const {hint,area,row}=lines[i]
   area.hidden=false;area.value='';hint.hidden=true;row.classList.add('writing')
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
     compare(active?.parts,d.parts,flags.map((v,i)=>v||(reviseOnly!==null&&reviseOnly!==i)),d.notice)
   }catch{return rollback('The draft could not be verified. Your previous work is unchanged. Try again.',true)}
   change.value=''
   commit(d.parts,flags);freeze(false);ready()
   committed()
   report('Draft ready. '+plan.verification)
   if(!studio.hidden&&phone.matches&&form.getBoundingClientRect().bottom>innerHeight*0.5)topOf(manuscript)
   break
 }
 }
}
form.onsubmit=async e=>{
 e.preventDefault()
 const issue=rules.submit[mask(asking,busy||locked(),!field.value.trim(),active&&!values().every(valid))]
 if(issue===1)return
 if(issue===3)field.focus()
 if(issue)return report(rules.problems[issue],true)
 snapshot()
 note.hidden=true;action.textContent=''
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
 auto(value){setAuto(value);if(value)window.FMPVoice?.warm();if(!value)this.stop(true);else if(!worker)startWorker();else power(powerState,pct,loaded?rules.weights[3]:'Loading AI')},
 get state(){return {auto,loaded,busy,chat:!!asking,mode:idleMode(),state:powerState}}
}
$('copy-draft').onclick=()=>copy(draftText(),'Draft copied.','Clipboard unavailable. Select the text or save it as a file.')
$('save-draft').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([draftText()+'\n'],{type:'text/plain;charset=utf-8'}))
 a.download='fmp-draft-'+active.number+'.txt'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function restore(){
 paint(active?.parts,active?.locks);newInput();updateButtons();committed()
}
$('undo-draft').onclick=()=>{
 if(!history.length)return
 active=history.pop();field.value=active.brief;detail.value=active.detail;domain=active.domain;lens=active.lens
 restore();report('Previous draft restored.')
}
$('clear-draft').onclick=()=>{
 if(!confirm('Clear this draft, its earlier takes and the brief?'))return
 active=null;history=[];detail.value=field.value=$('seed').value=change.value=''
 select.value='auto';restore();field.focus()
}
newInput();cacheState()
})()
