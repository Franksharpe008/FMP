/* First Move Protocol · Frank Sharpe · MIT */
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
const steps=['Compare the result with what you expected.','Try a different method and check it on fresh work.','Start the next matching task with the verified method.']
const poses=all('.stage img')
const controls=all('.selector button')
controls.forEach((button,i)=>button.onclick=()=>{
  controls.forEach((b,j)=>{activate(b,i===j);poses[j].hidden=i!==j;poses[j].classList.toggle('arrive',i===j)})
  byId('stage-text').textContent=steps[i]
})
const views=['angles','blood','teach','batch']
function switchView(key){
  for(const name of views){
    byId(name).hidden=key!==name
    activate(byId(name+'-tab'),key===name)
  }
}
for(const key of views)byId(key+'-tab').onclick=()=>{
  switchView(key)
  if(views.includes(location.hash.slice(1)))history.replaceState(null,'','#'+key)
}
function openView(){
  const key=location.hash.slice(1)
  if(views.includes(key)||key==='lab'){
    switchView(key==='lab'?'angles':key)
    byId('lab').scrollIntoView()
  }
}
window.addEventListener('hashchange',openView)
window.addEventListener('load',openView,{once:true})
document.querySelectorAll('a[href="#blood"],a[href="#lab"]').forEach(a=>a.addEventListener('click',()=>{
  if(location.hash===a.hash)openView()
}))
const preset=[
  [' Red |RED|Blue','red|blue'],['   |GOLD| Teal ','gold|teal'],['lime|Slate|LIME ','lime|slate'],
  ['JADE | JADE|| SunSET  ','jade|sunset'],['Moss|oak| MOSS |  ','moss|oak']
]
const words={trim:'Trim spaces',compact:'Condense spaces',lower:'Lowercase',upper:'Uppercase',nonempty:'Drop empty items',unique:'Remove repeats',basename:'Keep filenames',stem:'Remove extensions',sort:'Sort',reverse:'Reverse'}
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
let evidence=null,program=null,choices=[]
function resetMethod(keepChoices=false){
  if(keepChoices!==true)choices=[]
  byId('choice-log').hidden=true
  evidence=null;program=null
  byId('method-result').hidden=true
  message(byId('method-msg'))
  byId('prediction').textContent=''
  byId('challenge').textContent=''
}
function fillMethod(sample){
  resetMethod()
  rows.forEach((pair,i)=>pair.forEach((el,j)=>{el.value=sample?preset[i][j]:''}))
  byId('fresh').value=sample?'Sky| Ocean |SKY| |SAND':''
}
fillMethod(true)
byId('sample').onclick=()=>fillMethod(true)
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
function solve(refining){
  resetMethod(refining)
  const output=byId('method-msg')
  try{
    const pairs=rows.map(([a,b])=>({input:list(a.value),expected:list(b.value)}))
    const examples=[...pairs.slice(0,3),...choices],holdout=pairs.slice(3)
    const result=FMPMethods.propose(examples,holdout)
    if(!result.program){
      message(output,'No match after '+result.evaluated+' candidates. Check the examples or use simpler operations.',true)
    }else if(!result.passed){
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
    solve(choices.length>0)
    message(output,reason+' Prior result retained.',true)
    return
  }
  output.scrollIntoView({block:'start'})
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
let report=null,previous=null
const originals=new Map(),pending=new Map()
function resetBatch(){
  byId('csv-result').hidden=true
  byId('findings').replaceChildren()
  byId('compare').disabled=pending.size>0
  message(byId('csv-msg'))
  report=null
}
function setExample(sample){
  pending.clear();originals.clear();previous=null
  ref.value=sample?fixture[0]:''
  got.value=sample?fixture[1]:''
  resetBatch()
}
byId('csv-example').onclick=()=>setExample(true)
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
    }
  }
}
byId('checker').onsubmit=e=>{
  e.preventDefault();resetBatch()
  if(pending.size)return
  const output=byId('csv-msg')
  try{
    const expected=FMPBatch.parseCSV(originals.get(ref)??ref.value,'expected')
    const returned=FMPBatch.parseCSV(originals.get(got)??got.value,'returned')
    report=FMPBatch.reconcile({expected,returned})
    const count=report.findings.length
    const next=new Set(report.findings.map(row=>JSON.stringify(row)))
    let delta=''
    if(previous){
      const shared=[...previous].filter(x=>next.has(x)).length
      delta=' '+(previous.size-shared)+' previous issues cleared. '+(next.size-shared)+' new.'
    }
    previous=next
    message(output,expected.length+' expected · '+returned.length+' returned · '+(count===0?'All records match.':count+(count===1?' issue.':' issues.'))+delta,count>0)
    byId('csv-result').hidden=false
    byId('corrected').hidden=!(ref.value===fixture[0]&&got.value===fixture[1])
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
  output.scrollIntoView({block:'start'})
}
byId('corrected').onclick=()=>{
  if(ref.value!==fixture[0]||got.value!==fixture[1])return
  got.value=fixture[2];originals.delete(got);resetBatch()
  message(byId('csv-msg'),'Corrected example loaded. Check the batch again.')
  byId('compare').focus()
}
byId('save-report').onclick=()=>{if(report)save('fmp-report.json',report)}
for(const button of all('.copy'))button.onclick=async()=>{
  const code=button.previousElementSibling
  const report=byId('copy-status')
  button.parentElement.after(report)
  try{
    await navigator.clipboard.writeText(code.textContent)
    byId('copy-status').textContent='Copied '+button.dataset.what+'.'
  }catch{
    const range=document.createRange()
    range.selectNodeContents(code)
    const selection=getSelection()
    selection.removeAllRanges();selection.addRange(range)
    byId('copy-status').textContent='Command selected. Copy it with your keyboard or device menu.'
  }
}
