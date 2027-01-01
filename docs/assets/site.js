/* First Motion Protocol · Frank Sharpe · MIT */
'use strict'
const byId=id=>document.getElementById(id)
const all=s=>Array.from(document.querySelectorAll(s))
const activate=(button,yes)=>button.setAttribute('aria-pressed',String(yes))
function message(el,text='',bad=false){
  el.textContent=text
  el.classList.toggle('error',bad)
}
function save(name,value){
  const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'}))
  const link=document.createElement('a')
  link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function menu(show){
  byId('links').classList.toggle('open',show)
  byId('menu').setAttribute('aria-expanded',String(show))
}
byId('menu').onclick=()=>menu(!byId('links').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&byId('links').classList.contains('open')){menu(false);byId('menu').focus()}
})
const poses=all('.stage img')
const controls=all('.selector button')
controls.forEach((button,i)=>button.onclick=()=>{
  controls.forEach((b,j)=>{activate(b,i===j);poses[j].hidden=i!==j;poses[j].classList.toggle('arrive',i===j)})
  byId('stage-text').textContent=button.dataset.description
})
const views=all('.tabs button[aria-controls]').map(button=>button.getAttribute('aria-controls'))
const firstView=byId('lab').querySelector('.tabs button[aria-pressed="true"]').getAttribute('aria-controls')
function switchView(key){
  for(const name of views){
    byId(name).hidden=key!==name
    activate(byId(name+'-tab'),key===name)
  }
}
for(const key of views)byId(key+'-tab').onclick=()=>{
  switchView(key)
  history.replaceState(null,'','#'+key)
}
function openView(){
  const key=location.hash.slice(1)
  if(views.includes(key)||key==='lab'){
    switchView(key==='lab'?firstView:key)
    byId('lab').scrollIntoView()
  }
}
window.addEventListener('hashchange',openView)
window.addEventListener('load',openView,{once:true})
document.querySelectorAll('a[href="#blood"],a[href="#lab"],a[href="#studio"]').forEach(a=>a.addEventListener('click',()=>{
  if(location.hash===a.hash)openView()
}))
const lessons=(window.fmpIdeas?.bank||JSON.parse(byId('fmp-catalog').textContent)).lists
const preset=lessons.examples
const words=Object.fromEntries(FMPMethods.vocabulary.map((k,i)=>[k,lessons.labels[i]]))
const bit=k=>1<<FMPMethods.vocabulary.indexOf(k)
// Keep dynamic fields in the browser. The offline engine sees only a
// practice request, synthetic names, or numeric comparison observations.
function listPractice(kind,steps,text=''){
  const core=fmpMotion.core,data=new TextEncoder().encode(text),size=data.length+512
  const p=core.blood_alloc(size,16)>>>0
  if(!p)throw Error('Practice buffer unavailable')
  try{
    new Uint8Array(core.memory.buffer,p,data.length).set(data)
    if(kind<0)return core.list_help(p,data.length)
    const mask=typeof steps==='number'?steps:steps.reduce((v,s)=>v|bit(s),0)
    const n=core.list_example(kind,mask,p,data.length,p+data.length,512)
    if(n<0)throw Error('Invalid practice words')
    return new TextDecoder().decode(new Uint8Array(core.memory.buffer,p+data.length,n)).split('\x1f')
  }finally{core.blood_free(p,size)}
}
const rows=preset.map((unused,i)=>{
  const row=document.createElement('div'),tag=document.createElement('span')
  row.className='row';tag.className='case'
  tag.textContent=i<3?'Learn '+(i+1):'Test '+(i-2)
  row.append(tag);byId('pairs').append(row)
  return ['Input list','Expected result'].map((title,j)=>{
    const label=document.createElement('label')
    const field=document.createElement('input')
    label.dataset.title=title;field.id='case-'+i+'-'+j
    field.maxLength=1024;field.type='text';field.required=true;field.spellcheck=false
    field.setAttribute('aria-label',tag.textContent+' · '+title)
    field.setAttribute('autocapitalize','off')
    label.append(field);row.append(label)
    return field
  })
})
let evidence=null,program=null,choices=[],methodNote='',methodIssues=0
let sampleMethod=null
function methodFields(){return [...rows.flat().map(field=>field.value),byId('fresh').value]}
function announceTool(key){
  byId(key).dispatchEvent(new Event('fmp-change'))
}
function resetMethod(keepChoices=false){
  if(keepChoices!==true)choices=[]
  byId('choice-log').hidden=true
  evidence=null;program=null;methodNote='';methodIssues=0
  byId('program').textContent=''
  byId('method-result').hidden=true
  message(byId('method-msg'))
  byId('prediction').textContent=''
  byId('challenge').textContent=''
  announceTool('teach')
}
function fillMethod(sample,data=preset,trial='Sky| Ocean |SKY| |SAND'){
  resetMethod()
  rows.forEach((pair,i)=>pair.forEach((el,j)=>{el.value=sample?data[i][j]:''}))
  byId('fresh').value=sample?trial:''
  sampleMethod=methodFields()
  announceTool('teach')
}
fillMethod(true)
byId('sample').onclick=()=>{
  if(sampleMethod&&methodFields().some((v,i)=>v!==sampleMethod[i])&&!confirm('Replace the current list examples?'))return
  fillMethod(true);solve(false)
}
byId('empty').onclick=()=>{fillMethod(false);rows[0][0].focus()}
byId('training').oninput=resetMethod
const list=text=>text==='[]'?[]:text.split('|')
const visibleList=list=>JSON.stringify(list).replaceAll(' ','·')
function chooseQuestion(q){
  const box=byId('challenge')
  box.replaceChildren()
  box.hidden=!q||choices.length>=4
  if(box.hidden)return
  const caption=document.createElement('strong'),note=document.createElement('p')
  caption.textContent='Two methods fit. Which result do you want?'
  note.textContent='For '+visibleList(q.input)+' choose a result below to refine the method. A dot (·) shows a space.'
  box.append(caption,note)
  const options=document.createElement('div')
  options.className='answerset'
  for(const expected of [q.current,q.alternative]){
    const button=document.createElement('button')
    button.type='button';button.textContent=visibleList(expected)
    button.onclick=()=>{choices.push({input:q.input,expected});solve(true)}
    options.append(button)
  }
  box.append(options)
}
byId('training').onsubmit=e=>{e.preventDefault();solve(false)}
function solve(refining,scroll=true){
  resetMethod(refining)
  const output=byId('method-msg')
  try{
    const pairs=rows.map(([a,b])=>({input:list(a.value),expected:list(b.value)}))
    const examples=[...pairs.slice(0,3),...choices],holdout=pairs.slice(3)
    const result=FMPMethods.propose(examples,holdout)
    if(!result.program){
      message(output,'No match after '+result.evaluated+' candidates. Check the examples or use simpler operations.',true)
    }else if(!result.passed){
      methodNote=result.failed.map(k=>{
        const wanted=holdout[k].expected,actual=result.predictions[k]
        const sameWith=fn=>actual.length===wanted.length&&actual.every((v,i)=>fn(v)===fn(wanted[i]))
        const issue=fmpMotion.core.list_issue(+(actual.length===wanted.length),+sameWith(v=>v.trim()),
          +sameWith(v=>v.toLowerCase()),+(JSON.stringify([...actual].sort())===JSON.stringify([...wanted].sort())))
        methodIssues|=1<<issue
        const difference=lessons.issues[issue]
        return 'Test '+(k+1)+' failed ('+difference+').'
      }).join(' ')+' Rejected steps: '+(result.program.map(n=>words[n]).join(' then ')||'no changes')+'.'
      const failed=result.failed.map(k=>'Test '+(k+1)+' produced '+JSON.stringify(result.predictions[k])).join('. ')
      message(output,'Method rejected. '+failed+'. Check the expected values and the training examples.',true)
    }else{
      program=result.program
      const noChange=program.length===0
      message(output,noChange?'The inputs already match. No change needed.':choices.length?examples.length+' examples matched. Both original tests passed again.':'3 examples matched. Both fresh tests passed.')
      byId('program').textContent=noChange?'Keep the original list':program.map(n=>words[n]).join(' → ')
      byId('method-details').textContent=result.evaluated+' candidates checked. The method stays here until you edit the examples or reload.'
      chooseQuestion(result.question)
      byId('carry-note').hidden=noChange
      const history=byId('choice-log')
      history.replaceChildren()
      history.hidden=!choices.length
      if(choices.length){
        const undo=document.createElement('button')
        undo.type='button';undo.className='link';undo.textContent='Undo last choice'
        undo.onclick=()=>{choices.pop();solve(true)}
        history.append(choices.length+' extra example'+(choices.length===1?'':'s')+' included. ',undo)
      }
      byId('method-result').hidden=false
      byId('get-method').hidden=noChange
      evidence={family:'site-list',version:'v1',examples,holdout}
    }
  }catch(err){message(output,err.message,true)}
  if(refining && !program && choices.length){
    choices.pop()
    const reason=output.textContent
    solve(choices.length>0,scroll)
    message(output,reason+' Prior result retained.',true)
    announceTool('teach')
    return
  }
  announceTool('teach')
  if(scroll)output.scrollIntoView({block:'start'})
}
byId('fresh').oninput=()=>{byId('prediction').textContent=''}
byId('apply').onsubmit=e=>{
  e.preventDefault()
  if(!program)return
  try{
    const next=list(byId('fresh').value)
    const seen=[...evidence.examples,...evidence.holdout].some(x=>JSON.stringify(x.input)===JSON.stringify(next))
    const answer=FMPMethods.transform(next,program)
    byId('prediction').textContent=(seen?'Replayed case. ':'Candidate on new data. Review before use. ')+JSON.stringify(answer)
  }catch(err){byId('prediction').textContent=err.message}
}
byId('get-method').onclick=()=>{if(program?.length&&evidence)save('fmp-examples.json',evidence)}
const ref=byId('expected'),got=byId('returned')
const fixture=['id,run,value,keep\n001,R2,Dock 3,false\n002,R2,Dock 4,true\n003,R2,Dock 2,false\n004,R2,Dock 5,false',
  'id,run,value\n001,R1,Dock 3\n002,R2,Dock 9\n003,R2,Dock 2\n003,R2,Dock 2',
  'id,run,value\n003,R2,Dock 2\n004,R2,Dock 5\n002,R2,Dock 4\n001,R2,Dock 3']
const meanings={duplicate:'Repeated return. Identify the valid result.',missing:'No return. Check the original job.',stale:'Run does not match. Get the current result.',wrong:'Value changed. Check the expected value.',protected:'A protected value changed. Review the exception.',unexpected:'No expected ID. Check case and spelling.'}
let report=null,previous=null,activeFixture=fixture
const originals=new Map(),pending=new Map()
function resetBatch(){
  byId('csv-result').hidden=true
  byId('findings').replaceChildren()
  byId('compare').disabled=pending.size>0
  message(byId('csv-msg'))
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
function runExample(scroll=true){
  if((ref.value||got.value)&&!hasExample()&&!(ref.value===activeFixture[0]&&got.value===activeFixture[2])&&!confirm('Replace the CSV inputs with the examples?'))return
  setExample(true);checkBatch(scroll);return true
}
byId('csv-example').onclick=()=>runExample()
byId('clear-csv').onclick=()=>{setExample(false);ref.focus()}
for(const [file,area] of [[byId('ref'),ref],[byId('got'),got]]){
  area.oninput=()=>{originals.delete(area);pending.delete(area);if(area===ref)previous=null;resetBatch()}
  file.onchange=async()=>{
    const value=file.files[0]
    file.value=''
    if(!value)return
    const ticket=Symbol()
    pending.set(area,ticket);originals.delete(area);area.value=''
    if(area===ref)previous=null
    resetBatch()
    try{
      if(value.size>FMPBatch.maxBytes)throw Error('Choose a CSV of 1 MiB or less.')
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await value.arrayBuffer())
      if(pending.get(area)!==ticket)return
      originals.set(area,text);area.value=text
    }catch(err){
      if(pending.get(area)===ticket)message(byId('csv-msg'),err instanceof TypeError?'Use a UTF-8 CSV.':err.message,true)
    }finally{
      if(pending.get(area)===ticket)pending.delete(area)
      byId('compare').disabled=pending.size>0
      announceTool('batch')
    }
  }
}
function hasExample(){
  return originals.size===0&&ref.value===activeFixture[0]&&got.value===activeFixture[1]
}
byId('checker').onsubmit=e=>{e.preventDefault();checkBatch()}
function checkBatch(scroll=true){
  resetBatch()
  if(pending.size)return
  const output=byId('csv-msg')
  try{
    const expected=FMPBatch.parseCSV(originals.get(ref)??ref.value,'expected')
    const returned=FMPBatch.parseCSV(originals.get(got)??got.value,'returned')
    report=FMPBatch.reconcile({expected,returned},undefined,window.fmpRecordIndex)
    const count=report.findings.length
    const next=new Set(report.findings.map(row=>JSON.stringify(row)))
    let delta=''
    if(previous){
      const shared=[...previous].filter(x=>next.has(x)).length
      if(previous.size!==shared||next.size!==shared)delta=' '+(previous.size-shared)+' previous issues cleared. '+(next.size-shared)+' new.'
    }
    previous=next
    message(output,expected.length+' expected · '+returned.length+' returned · '+(count===0?'All records match.':count+(count===1?' issue.':' issues.'))+delta,count>0)
    byId('csv-result').hidden=false
    byId('corrected').hidden=!hasExample()
    if(count){
      const ul=document.createElement('ul')
      for(const [code,id] of report.findings.slice(0,30)){
        const li=document.createElement('li'),key=document.createElement('code')
        key.textContent=JSON.stringify(id)
        li.append(key,' · '+meanings[code]);ul.append(li)
      }
      byId('findings').append(ul)
      if(count>30)byId('findings').append('First 30 shown. Save the report for all findings.')
    }else byId('findings').textContent='Both independent checks agree with the expected file.'
  }catch(err){message(output,err.message,true)}
  announceTool('batch')
  if(scroll)output.scrollIntoView({block:'start'})
}
byId('corrected').onclick=()=>{
  if(!hasExample())return
  got.value=activeFixture[2];originals.delete(got);resetBatch()
  checkBatch(true)
}
byId('save-report').onclick=()=>{if(report)save('fmp-report.json',report)}
// Assistants receive the checker’s result and aggregate counts. Keep raw CSV rows,
// IDs and example values out of their context. Suggestions never decide a check.
const toolHelp=(()=>{
  const pick=(items,last)=>{
    const rest=items.filter(item=>item!==last)
    return rest[Math.floor(Math.random()*rest.length)]
  }
  const shuffle=items=>{
    const pool=items.slice(),out=[]
    while(pool.length)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
    return out
  }
  const sampleRules=lessons.samples
  const sampleBatches=[0,1,2,3,4]
  let lastRule,lastBatch
  function changeMethod(selected){
    const fields=methodFields()
    if((choices.length||(fields.some(Boolean)&&fields.some((v,i)=>v!==sampleMethod[i])))&&
        !confirm('Replace your current examples and test list with a practice set?'))return
    const rule=lastRule=selected||pick(sampleRules,lastRule)
    const names=shuffle(rule[1].split(' '))
    const kind=sampleRules.indexOf(rule)
    const cases=Array.from({length:6},(_,i)=>{
      const sample=listPractice(kind<0?6:kind,rule[2]||[],names[i*2]+' '+names[i*2+1])
      return kind<0?[sample.join('|'),FMPMethods.transform(sample,rule[2]).join('|')]:sample
    })
    fillMethod(true,cases,cases[5][0])
    solve(false,false)
    return rule[0]
  }
  function changeBatch(){
    if(pending.size)return
    const corrected=ref.value===activeFixture[0]&&got.value===activeFixture[2]&&!originals.size
    if((ref.value||got.value)&&!hasExample()&&!corrected&&
       !confirm('Replace both inputs with practice data? Your original files will stay unchanged.'))return
    const example=lastBatch=pick(sampleBatches,lastBatch)
    const start=Math.floor(100+Math.random()*800),version=2+Math.floor(7*Math.random())
    const order=Uint8Array.from(shuffle(example===4?[0,1,2,3,4,5]:[0,1,2,3,4]))
    const [label,...tables]=recordFields(order,(core,p,dest)=>core.record_sample(example,start,version,p,order.length,dest,512))
    setExample(true,tables)
    checkBatch(false)
    return label
  }
  function outcome(label,summary,question,kind='ready',extra=''){
    return {label,summary,question,kind,detail:[summary,extra].filter(Boolean).join(' ')}
  }
  function method(){
    const msg=byId('method-msg').textContent
    if(program){
      const label=byId('program').textContent
      const example=listPractice(7,program)
      const proof='Example · '+visibleList(example)+' → '+visibleList(FMPMethods.transform(example,program))
      const explain=byId('challenge').hidden?'':'Two rules fit. The result buttons let the visitor choose.'
      return outcome('Explain my method','Both tests passed · '+label+'. '+proof,
        'Suggest one short name for a practice list. Reply with a single name only.','pass',explain+(byId('method-msg').classList.contains('error')?' The latest refinement failed. Prior method retained.':''))
    }
    if(msg)return outcome('Explain the failure',methodNote||msg,
      'Give one invented example word for testing a difference. Reply with just one plain word.','review')
    const filled=rows.flat().filter(el=>el.value).length
    if(filled===10)return outcome('Find & explain','Five pairs ready. Find the rule and check it on the last two.',
      'How do these three learning pairs and two tests work?')
    return outcome('Help me get started','Fill both columns for all five rows. Use | between items.',
      'Give me a very simple example of removing repeated labels, showing one input list and expected list separated with | characters.')
  }
  const priorities=['protected','duplicate','unexpected','missing','stale','wrong']
  function guidance(state,result,answer=''){
    // Pass only aggregate counts and a reply, never visitor rows or identifiers.
    const counts=new Int32Array(priorities.length)
    for(const [type] of result?.findings||[]){
      const i=priorities.indexOf(type)
      if(i<0)throw Error('Unknown issue. Recheck the original files.')
      counts[i]++
    }
    const src=new TextEncoder().encode(answer.toLowerCase())
    const input=new Uint8Array(counts.byteLength+src.length)
    input.set(new Uint8Array(counts.buffer))
    input.set(src,counts.byteLength)
    return recordFields(input,(core,p,dest)=>core.record_help(state,result?.expected??0,result?.returned??0,p,counts.length,p+counts.byteLength,src.length,dest,512))
  }
  function recordFields(input,run){
    const core=window.fmpMotion.core
    const len=input.length+512,p=core.blood_alloc(len,16)>>>0
    if(!p)throw Error('Cannot prepare record guidance.')
    try{
      const dest=p+input.length
      new Uint8Array(core.memory.buffer,p,input.length).set(input)
      const n=run(core,p,dest)
      if(n<=0||n>512)throw Error('Check the record counts.')
      return new TextDecoder().decode(new Uint8Array(core.memory.buffer,dest,n)).split('\x1f')
    }finally{core.blood_free(p,len)}
  }
  function batch(){
    if(!window.fmpMotion?.core)return outcome('Show me the format','Use a browser with WebAssembly for record checks.','How do the two files work?')
    const msg=byId('csv-msg')
    const state=pending.size?4:report?6:msg.textContent&&msg.classList.contains('error')?5:(+!!ref.value+2*!!got.value)
    const fields=guidance(state,report)
    if(state===5)fields[1]=msg.textContent
    return outcome(...fields)
  }
  // For a rejected rule the model may suggest a practice word, never a diagnosis.
  function explainMethod(){
    if(program){
      const ops=program.slice()
      return text=>{
        const name=text.trim().replace(/[.!]$/,'')
        let trial=listPractice(8,ops,name)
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
    return text=>reason+' '+listPractice(9,issues,text.trim().replace(/[.!]$/,''))[0]
  }
  function explainMatch(){
    const checked=report
    if(checked)return text=>guidance(7,checked,text)[0]
  }
  function receiveMethod(raw){
    const text=raw.trim()
    if(!text.includes('\n')&&text.includes('|')&&text.length<=byId('fresh').maxLength&&!text.includes('?')){
      if(!program&&rows.flat().every(e=>e.value))solve(false,false)
      if(program){
        const trial=byId('fresh')
        if(trial.value&&trial.value!==sampleMethod.at(-1)&&trial.value!==text&&!confirm('Replace your test list?'))return false
        trial.value=raw
        byId('apply').requestSubmit()
        byId('prediction').scrollIntoView({block:'center'})
        return 'Show the same method on a new practice list. Suggest a single name only.'
      }
    }
    const selected=listPractice(-1,[],text.replace(/[A-Z]/g,c=>c.toLowerCase()))
    if(!selected)return
    const steps=lessons.order.filter(s=>selected&bit(s))
    const label=steps.map(s=>words[s]).join(' → ')
    const rule=[label,lessons.custom,steps]
    if(!changeMethod(rule))return false
    return 'Show '+label+' on a practice list. Suggest a single short name only.'
  }
  function receiveCSV(raw){
    // Paste a complete table here and route it directly to the local checker.
    const left=/^id,run,value,keep(?:\r?\n|$)/i.test(raw)
    if(!left&&!/^id,run,value(?:\r?\n|$)/i.test(raw)){
      if(raw.includes('\n')&&raw.includes(',')){
        return {error:'Paste one CSV into Expected or Returned below to check its format. Your text is still here.'}
      }
      return
    }
    const area=left?ref:got
    if(area.value&&area.value!==raw&&!hasExample()&&!confirm('Replace the '+(left?'expected':'returned')+' table with the pasted CSV?'))return false
    area.value=raw
    area.dispatchEvent(new Event('input',{bubbles:true}))
    return 'I added the '+(left?'expected':'returned')+' CSV. What should I check next?'
  }
  return {
    teach:{state:method,receive:receiveMethod,explainMethod,shuffle:changeMethod,check:()=>{if(!byId('method-msg').textContent&&rows.flat().every(e=>e.value))solve(false,false)}},
    batch:{state:batch,runExample:()=>runExample(false),receive:receiveCSV,explainMatch,shuffle:changeBatch,check:()=>{if(!pending.size&&!report&&ref.value&&got.value)checkBatch(false)}}
  }
})()
