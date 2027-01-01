/* First Motion Protocol · Frank Sharpe · MIT */
'use strict'
const $=id=>document.getElementById(id)
const all=s=>[...document.querySelectorAll(s)]
const json=JSON.stringify
const mask=(...flags)=>flags.reduce((m,v,i)=>v?m|1<<i:m,0)
const activate=(button,yes)=>button.setAttribute('aria-pressed',String(yes))
function message(el,text='',bad=false){
  el.textContent=text
  el.classList.toggle('error',bad)
}
function save(name,value){
  const url=URL.createObjectURL(new Blob([json(value,null,2)+'\n'],{type:'application/json'}))
  const link=document.createElement('a')
  link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
const menuButton=$('menu'),links=$('links').classList
function menu(show){
  links.toggle('open',show)
  menuButton.setAttribute('aria-expanded',show)
}
menuButton.onclick=()=>menu(!links.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&links.contains('open')){menu(false);menuButton.focus()}
})
const poses=all('.stage img')
const controls=all('.selector button')
controls.forEach((button,i)=>button.onclick=()=>{
  controls.forEach((b,j)=>{activate(b,i===j);poses[j].hidden=i!==j;poses[j].classList.toggle('arrive',i===j)})
  $('stage-text').textContent=button.dataset.description
})
const tabs=new Map(all('.tabs button[aria-controls]').map(b=>[b.getAttribute('aria-controls'),b]))
const firstView=[...tabs].find(([,b])=>b.getAttribute('aria-pressed')==='true')[0]
function switchView(key){
  for(const [name,tab] of tabs){
    $(name).hidden=key!==name
    activate(tab,key===name)
  }
}
for(const [key,tab] of tabs)tab.onclick=()=>{
  switchView(key)
  history.replaceState(null,'','#'+key)
}
function openView(){
  const key=location.hash.slice(1)
  if(tabs.has(key)||key==='lab'){
    switchView(key==='lab'?firstView:key)
    $('lab').scrollIntoView()
  }
}
window.addEventListener('hashchange',openView)
window.addEventListener('load',openView,{once:true})
all('a[href="#blood"],a[href="#lab"],a[href="#studio"]').forEach(a=>a.addEventListener('click',()=>{
  if(location.hash===a.hash)openView()
}))
const lessons=(window.fmpIdeas?.bank||JSON.parse($('fmp-catalog').textContent)).lists
const {examples:preset,lesson,records}=lessons
const words=Object.fromEntries(FMPMethods.vocabulary.map((k,i)=>[k,lessons.labels[i]]))
const bit=k=>1<<FMPMethods.vocabulary.indexOf(k)
const describe=(steps,join=' → ')=>steps.map(s=>words[s]).join(join)
const encode=text=>new TextEncoder().encode(text)
// Only practice requests, invented names and aggregate counts enter this buffer.
function practice(name,args,input,counts){
  const list=name.startsWith('list_'),core=(list?fmpMotion:window.fmpMotion).core
  const offset=counts?.byteLength||0,size=offset+input.length+512
  const p=core.blood_alloc(size,16)>>>0
  if(!p)throw Error(list?'Practice buffer unavailable':'Cannot prepare record guidance.')
  try{
    const data=p+offset,dest=data+input.length
    if(counts){
      new Int32Array(core.memory.buffer,p,counts.length).set(counts)
      args.push(p,counts.length)
    }
    new Uint8Array(core.memory.buffer,data,input.length).set(input)
    if(name==='list_help')return core.list_help(data,input.length)
    const n=core[name](...args,data,input.length,dest,512)
    if(n<0||n>512||(!list&&!n))throw Error(list?'Invalid practice words':'Check the record counts.')
    return new TextDecoder().decode(new Uint8Array(core.memory.buffer,dest,n)).split('\x1f')
  }finally{core.blood_free(p,size)}
}
function listPractice(kind,steps,text=''){
  const ops=typeof steps==='number'?steps:steps.reduce((v,s)=>v|bit(s),0)
  return practice('list_example',[kind,ops],encode(text))
}
function child(parent,name,text='',cls=''){
  const el=document.createElement(name)
  if(cls)el.className=cls
  el.textContent=text
  parent.append(el)
  return el
}
function choice(parent,label,select,cls){
  const el=child(parent,'button',label,cls)
  el.type='button';el.onclick=select
}
const fresh=$('fresh'),prediction=$('prediction'),challenge=$('challenge')
const methodMsg=$('method-msg'),stepsShown=$('program'),historyLog=$('choice-log')
const rows=lesson.cases.map((name,i)=>{
  const row=child($('pairs'),'div','','row')
  child(row,'span',name,'case')
  return ['Input list','Expected result'].map((title,j)=>{
    const label=child(row,'label'),field=fresh.cloneNode()
    label.dataset.title=title;field.id='case-'+i+'-'+j
    field.setAttribute('aria-label',name+' · '+title)
    field.setAttribute('autocapitalize','off')
    label.append(field)
    return field
  })
})
const fields=rows.flat(),complete=()=>fields.every(el=>el.value)
let evidence=null,program=null,choices=[],methodNote='',methodIssues=0,sampleMethod
const methodFields=()=>[...fields,fresh].map(el=>el.value)
function replaceMethod(action,prompt){
  const values=methodFields(),edited=values.some((v,i)=>v!==sampleMethod[i])
  const flags=lesson.confirm[mask(edited,values.some(Boolean),choices.length)]
  return !(flags&action)||confirm(prompt)
}
function announceTool(key,scroll){
  $(key).dispatchEvent(new Event('fmp-change'))
  scroll?.scrollIntoView({block:'start'})
}
function resetMethod(keepChoices=false){
  if(keepChoices!==true)choices=[]
  historyLog.hidden=true
  evidence=null;program=null;methodNote='';methodIssues=0
  stepsShown.textContent=''
  $('method-result').hidden=true
  message(methodMsg)
  prediction.textContent=challenge.textContent=''
  announceTool('teach')
}
function fillMethod(sample,data=preset,trial='Sky| Ocean |SKY| |SAND'){
  resetMethod()
  rows.forEach((pair,i)=>pair.forEach((el,j)=>{el.value=sample?data[i][j]:''}))
  fresh.value=sample?trial:''
  sampleMethod=methodFields()
  announceTool('teach')
}
fillMethod(true)
$('sample').onclick=()=>{
  if(!replaceMethod(1,'Replace the current list examples?'))return
  fillMethod(true);solve(false)
}
$('empty').onclick=()=>{fillMethod(false);rows[0][0].focus()}
$('training').oninput=resetMethod
const list=text=>text==='[]'?[]:text.split('|')
const visibleList=list=>json(list).replaceAll(' ','·')
function chooseQuestion(q){
  challenge.replaceChildren()
  challenge.hidden=!q||choices.length>=lesson.refine
  if(challenge.hidden)return
  child(challenge,'strong','Two methods fit. Which result do you want?')
  child(challenge,'p','For '+visibleList(q.input)+' choose a result below to refine the method. A dot (·) shows a space.')
  const options=child(challenge,'div','','answerset')
  for(const expected of [q.current,q.alternative]){
    choice(options,visibleList(expected),()=>{choices.push({input:q.input,expected});solve(true)})
  }
}
$('training').onsubmit=e=>{e.preventDefault();solve(false)}
function solve(refining,scroll=true){
  resetMethod(refining)
  try{
    const pairs=rows.map(([a,b])=>({input:list(a.value),expected:list(b.value)}))
    const examples=[...pairs.slice(0,lesson.learn),...choices],holdout=pairs.slice(lesson.learn)
    const {program:candidate,passed,evaluated,failed:errors,predictions,question}=FMPMethods.propose(examples,holdout)
    if(!candidate){
      message(methodMsg,'No match after '+evaluated+' candidates. Check the examples or use simpler operations.',true)
    }else if(!passed){
      const failed=[]
      methodNote=errors.map(k=>{
        const name=lesson.cases[lesson.learn+k]
        const wanted=holdout[k].expected,actual=predictions[k]
        const sameSize=actual.length===wanted.length
        const sameWith=fn=>sameSize&&actual.every((v,i)=>fn(v)===fn(wanted[i]))
        const sorted=xs=>json([...xs].sort())
        const issue=fmpMotion.core.list_issue(sameSize,sameWith(v=>v.trim()),
          sameWith(v=>v.toLowerCase()),sorted(actual)===sorted(wanted))
        methodIssues|=1<<issue
        failed.push(name+' produced '+json(actual))
        return name+' failed ('+lessons.issues[issue]+').'
      }).join(' ')+' Rejected steps: '+(describe(candidate,' then ')||'no changes')+'.'
      message(methodMsg,'Method rejected. '+failed.join('. ')+'. Check the expected values and the training examples.',true)
    }else{
      program=candidate
      const noChange=program.length===0
      const [keep,initial,again]=lesson.success
      message(methodMsg,noChange?keep:choices.length?examples.length+again:initial)
      stepsShown.textContent=noChange?'Keep the original list':describe(program)
      $('method-details').textContent=evaluated+' candidates checked. The method stays here until you edit the examples or reload.'
      chooseQuestion(question)
      $('carry-note').hidden=$('get-method').hidden=noChange
      historyLog.replaceChildren()
      historyLog.hidden=!choices.length
      if(choices.length){
        historyLog.append(choices.length+' extra example'+(choices.length===1?'':'s')+' included. ')
        choice(historyLog,'Undo last choice',()=>{choices.pop();solve(true)},'link')
      }
      $('method-result').hidden=false
      evidence={family:'site-list',version:'v1',examples,holdout}
    }
  }catch(err){message(methodMsg,err.message,true)}
  if(refining && !program && choices.length){
    choices.pop()
    const reason=methodMsg.textContent
    solve(choices.length>0,scroll)
    message(methodMsg,reason+' Prior result retained.',true)
    announceTool('teach')
    return
  }
  announceTool('teach',scroll?methodMsg:null)
}
fresh.oninput=()=>{prediction.textContent=''}
$('apply').onsubmit=e=>{
  e.preventDefault()
  if(!program)return
  try{
    const next=list(fresh.value),key=json(next)
    const seen=[...evidence.examples,...evidence.holdout].some(x=>json(x.input)===key)
    const answer=FMPMethods.transform(next,program)
    prediction.textContent=(seen?'Replayed case. ':'Candidate on new data. Review before use. ')+json(answer)
  }catch(err){prediction.textContent=err.message}
}
$('get-method').onclick=()=>{if(program?.length&&evidence)save('fmp-examples.json',evidence)}
const ref=$('expected'),got=$('returned')
const {fixture,jobs,issues}=records
const meanings=Object.fromEntries(issues),priorities=Object.keys(meanings)
const csvMsg=$('csv-msg'),findings=$('findings'),compare=$('compare')
let report=null,previous=null,activeFixture=fixture
const originals=new Map(),pending=new Map()
function resetBatch(){
  $('csv-result').hidden=true
  findings.replaceChildren()
  compare.disabled=pending.size>0
  message(csvMsg)
  report=null
  announceTool('batch')
}
function setExample(sample,example=fixture){
  activeFixture=example
  pending.clear();originals.clear();previous=null
  ref.value=sample?example[0]:''
  got.value=sample?example[1]:''
  resetBatch()
}
// Replacement permissions for the example, practice and correction actions.
function canReplace(action){
  const same=ref.value===activeFixture[0]
  const state=mask(!ref.value&&!got.value,same&&got.value===activeFixture[1],
    same&&got.value===activeFixture[2],originals.size)
  return records.replace[state]&action
}
function runExample(scroll=true){
  if(!canReplace(1)&&!confirm('Replace the CSV inputs with the examples?'))return
  setExample(true);checkBatch(scroll);return true
}
$('csv-example').onclick=()=>runExample()
$('clear-csv').onclick=()=>{setExample(false);ref.focus()}
for(const [file,area] of [[$('ref'),ref],[$('got'),got]]){
  area.oninput=()=>{pending.delete(area);invalidate()}
  function invalidate(){
    originals.delete(area)
    if(area===ref)previous=null
    resetBatch()
  }
  file.onchange=async()=>{
    const value=file.files[0]
    file.value=''
    if(!value)return
    const ticket=Symbol()
    pending.set(area,ticket);area.value='';invalidate()
    try{
      if(value.size>FMPBatch.maxBytes)throw Error('Choose a CSV of 1 MiB or less.')
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await value.arrayBuffer())
      if(pending.get(area)!==ticket)return
      originals.set(area,text);area.value=text
    }catch(err){
      if(pending.get(area)===ticket)message(csvMsg,err instanceof TypeError?'Use a UTF-8 CSV.':err.message,true)
    }finally{
      if(pending.get(area)===ticket)pending.delete(area)
      compare.disabled=pending.size>0
      announceTool('batch')
    }
  }
}
const hasExample=()=>!!canReplace(4)
$('checker').onsubmit=e=>{e.preventDefault();checkBatch()}
function checkBatch(scroll=true){
  resetBatch()
  if(pending.size)return
  try{
    const parse=el=>FMPBatch.parseCSV(originals.get(el)??el.value,el.id)
    report=FMPBatch.reconcile({expected:parse(ref),returned:parse(got)},undefined,window.fmpRecordIndex)
    const count=report.findings.length
    const next=new Set(report.findings.map(row=>json(row)))
    let delta=''
    if(previous){
      const shared=[...previous].filter(x=>next.has(x)).length
      if(previous.size!==shared||next.size!==shared)delta=' '+(previous.size-shared)+' previous issues cleared. '+(next.size-shared)+' new.'
    }
    previous=next
    message(csvMsg,report.expected+' expected · '+report.returned+' returned · '+(count===0?'All records match.':count+(count===1?' issue.':' issues.'))+delta,count>0)
    $('csv-result').hidden=false
    $('corrected').hidden=!hasExample()
    if(count){
      const ul=child(findings,'ul')
      for(const [code,id] of report.findings.slice(0,30)){
        const li=child(ul,'li')
        child(li,'code',json(id))
        li.append(' · '+meanings[code])
      }
      if(count>30)findings.append('First 30 shown. Save the report for all findings.')
    }else findings.textContent='Both independent checks agree with the expected file.'
  }catch(err){message(csvMsg,err.message,true)}
  announceTool('batch',scroll?csvMsg:null)
}
$('corrected').onclick=()=>{
  if(!hasExample())return
  got.value=activeFixture[2];originals.delete(got);resetBatch()
  checkBatch(true)
}
$('save-report').onclick=()=>{if(report)save('fmp-report.json',report)}
// Assistants receive the checker’s result and aggregate counts. Keep raw CSV rows,
// IDs and example values out of their context. Suggestions never decide a check.
const toolHelp=(()=>{
  const random=n=>Math.floor(Math.random()*n)
  const pick=(items,last)=>{
    const rest=items.filter(item=>item!==last)
    return rest[random(rest.length)]
  }
  const shuffle=items=>{
    const pool=items.slice(),out=[]
    while(pool.length)out.push(pool.splice(random(pool.length),1)[0])
    return out
  }
  const {samples}=lessons
  let lastRule,lastBatch
  function changeMethod(selected){
    if(!replaceMethod(2,'Replace your current examples and test list with a practice set?'))return
    const rule=lastRule=selected||pick(samples,lastRule)
    const names=shuffle(rule[1].split(' '))
    const kind=samples.indexOf(rule)
    const cases=Array.from({length:rows.length+1},(_,i)=>{
      const sample=listPractice(kind<0?6:kind,rule[2]||[],names[i*2]+' '+names[i*2+1])
      return kind<0?[sample.join('|'),FMPMethods.transform(sample,rule[2]).join('|')]:sample
    })
    fillMethod(true,cases,cases.at(-1)[0])
    solve(false,false)
    return rule[0]
  }
  function changeBatch(){
    if(pending.size)return
    if(!canReplace(2)&&!confirm('Replace both inputs with practice data? Your original files will stay unchanged.'))return
    const example=lastBatch=pick(jobs,lastBatch)
    const args=[jobs.indexOf(example),Math.floor(100+Math.random()*800),2+random(7)]
    const [label,...tables]=practice('record_sample',args,Uint8Array.from(shuffle(example)))
    setExample(true,tables)
    checkBatch(false)
    return label
  }
  function outcome(label,summary,question,kind='ready',extra=''){
    return {label,summary,question,kind,detail:[summary,extra].filter(Boolean).join(' ')}
  }
  function method(){
    const msg=methodMsg.textContent
    const stage=lesson.stage[mask(complete(),msg,program)]
    const [label,summary,question,kind]=lesson.help[stage]
    if(!program)return outcome(label,summary||methodNote||msg,question,kind)
    const example=listPractice(7,program)
    const proof='Example · '+visibleList(example)+' → '+visibleList(FMPMethods.transform(example,program))
    const explain=challenge.hidden?'':'Two rules fit. The result buttons let the visitor choose.'
    return outcome(label,'Both tests passed · '+stepsShown.textContent+'. '+proof,question,kind,
      explain+(methodMsg.classList.contains('error')?' The latest refinement failed. Prior method retained.':''))
  }
  function guidance(state,result,answer=''){
    // Pass only aggregate counts and a reply, never visitor rows or identifiers.
    const counts=new Int32Array(priorities.length)
    for(const [type] of result?.findings||[]){
      const i=priorities.indexOf(type)
      if(i<0)throw Error('Unknown issue. Recheck the original files.')
      counts[i]++
    }
    return practice('record_help',[state,result?.expected??0,result?.returned??0],encode(answer.toLowerCase()),counts)
  }
  function batch(){
    if(!window.fmpMotion?.core)return outcome('Show me the format','Use a browser with WebAssembly for record checks.','How do the two files work?')
    const invalid=csvMsg.textContent&&csvMsg.classList.contains('error')
    const state=records.stage[mask(ref.value,got.value,invalid,report,pending.size)]
    const fields=guidance(state,report)
    if(state===5)fields[1]=csvMsg.textContent
    return outcome(...fields)
  }
  // For a rejected rule the model may suggest a practice word, never a diagnosis.
  const clean=text=>text.trim().replace(/[.!]$/,'')
  function explainMethod(){
    if(program){
      const ops=program.slice()
      return text=>{
        let trial=listPractice(8,ops,clean(text))
        const lines=['Practice list · '+visibleList(trial)]
        if(!ops.length)lines.push('No changes. The original list is the result.')
        for(const [i,op] of ops.entries()){
          trial=FMPMethods.transform(trial,[op])
          lines.push((i+1)+'. '+words[op]+' → '+visibleList(trial))
        }
        if(lines[0].includes('·',16))lines.push('A dot inside a name marks a space.')
        return lines.join('\n')
      }
    }
    if(!methodNote)return
    const reason=methodNote.split(' Rejected steps:')[0],issues=methodIssues
    return text=>reason+' '+listPractice(9,issues,clean(text))[0]
  }
  function explainMatch(){
    const checked=report
    if(checked)return text=>guidance(7,checked,text)[0]
  }
  function receiveMethod(raw){
    const text=raw.trim()
    if(!text.includes('\n')&&text.includes('|')&&text.length<=fresh.maxLength&&!text.includes('?')){
      if(!program&&complete())solve(false,false)
      if(program){
        if(fresh.value&&fresh.value!==sampleMethod.at(-1)&&fresh.value!==text&&!confirm('Replace your test list?'))return false
        fresh.value=raw
        $('apply').requestSubmit()
        prediction.scrollIntoView({block:'center'})
        return 'Show the same method on a new practice list. Suggest a single name only.'
      }
    }
    const data=encode(text.replace(/[A-Z]/g,c=>c.toLowerCase()))
    const selected=practice('list_help',[],data)
    if(!selected)return
    const steps=lessons.order.filter(s=>selected&bit(s))
    const label=describe(steps)
    const rule=[label,lessons.custom,steps]
    if(!changeMethod(rule))return false
    return 'Show '+label+' on a practice list. Suggest a single short name only.'
  }
  function receiveCSV(raw){
    // Paste a complete table here and route it directly to the local checker.
    const header=/^id,run,value(,keep)?(?:\r?\n|$)/i.exec(raw)
    if(!header){
      if(raw.includes('\n')&&raw.includes(',')){
        return {error:'Paste one CSV into Expected or Returned below to check its format. Your text is still here.'}
      }
      return
    }
    const area=header[1]?ref:got,name=area.id
    if(area.value&&area.value!==raw&&!hasExample()&&!confirm('Replace the '+name+' table with the pasted CSV?'))return false
    area.value=raw
    area.dispatchEvent(new Event('input',{bubbles:true}))
    return 'I added the '+name+' CSV. What should I check next?'
  }
  return {
    teach:{state:method,receive:receiveMethod,explainMethod,shuffle:changeMethod,check:()=>{if(!methodMsg.textContent&&complete())solve(false,false)}},
    batch:{state:batch,runExample:()=>runExample(false),receive:receiveCSV,explainMatch,shuffle:changeBatch,check:()=>{if(!pending.size&&!report&&ref.value&&got.value)checkBatch(false)}}
  }
})()
