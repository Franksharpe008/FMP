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
const steps=all('.stage-actions a').map(link=>link.dataset.step)
const poses=all('.stage img')
const controls=all('.selector button')
controls.forEach((button,i)=>button.onclick=()=>{
  controls.forEach((b,j)=>{activate(b,i===j);poses[j].hidden=i!==j;poses[j].classList.toggle('arrive',i===j)})
  byId('stage-text').textContent=steps[i]
})
const views=['studio','angles','blood','teach','batch']
function switchView(key){
  for(const name of views){
    byId(name).hidden=key!==name
    activate(byId(name+'-tab'),key===name)
  }
}
for(const key of views)byId(key+'-tab').onclick=()=>{
  switchView(key)
  if(byId('lab').getBoundingClientRect().top< -40)byId('lab').scrollIntoView()
  history.replaceState(null,'','#'+key)
}
function openView(){
  const key=location.hash.slice(1)
  if(views.includes(key)||key==='lab'){
    switchView(key==='lab'?'batch':key)
    byId('lab').scrollIntoView()
  }
}
window.addEventListener('hashchange',openView)
window.addEventListener('load',openView,{once:true})
document.querySelectorAll('a[href="#blood"],a[href="#lab"],a[href="#studio"],a[href="#batch"],a[href="#angles"],a[href="#teach"]').forEach(a=>a.addEventListener('click',()=>{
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
let evidence=null,program=null,choices=[],methodNote=''
let sampleMethod=null
function methodFields(){return [...rows.flat().map(field=>field.value),byId('fresh').value]}
function announceTool(key){
  byId(key).dispatchEvent(new Event('fmp-change'))
}
function resetMethod(keepChoices=false){
  if(keepChoices!==true)choices=[]
  byId('choice-log').hidden=true
  evidence=null;program=null;methodNote=''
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
        const difference=actual.length!==wanted.length?'different item counts':
          sameWith(v=>v.trim())?'outer spaces differ':sameWith(v=>v.toLowerCase())?'capitalization differs':
          JSON.stringify([...actual].sort())===JSON.stringify([...wanted].sort())?'the order differs':'the values differ'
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
// Use the full file checker's inputs and both of its reconciliation passes.
// The small example never touches a visitor's files or draft.
function startOrderCheck(){
 const output=byId('ticket-report'),button=byId('ticket-scan')
 function manifest(i){
   const sent=fixture[0].split('\n').slice(1).map(row=>row.split(',')[0])
   const got=fixture[i].split('\n').slice(1).map(row=>row.split(',')[0])
   for(const [id,values,other] of [['sample-sent',sent,got],['sample-got',got,sent]]){
     byId(id).replaceChildren(...values.map(value=>{
       const mark=document.createElement('b')
       mark.textContent=value
       mark.className=!other.includes(value)||values.indexOf(value)!==values.lastIndexOf(value)?'mismatch':''
       return mark
     }))
   }
 }
 manifest(1)
 let phase=0
 button.onclick=()=>{
   const next=(phase+1)%3
   const view=document.createDocumentFragment()
   if(next){
     try{
       const expected=FMPBatch.parseCSV(fixture[0],'expected')
       const returned=FMPBatch.parseCSV(fixture[next],'returned')
       const result=FMPBatch.reconcile({expected,returned},window.fmpCheckRuns)
       const labels={duplicate:'Listed twice',missing:'Missing',stale:'Old delivery record',protected:'Wrong dock'}
       const title=document.createElement('strong')
       title.textContent=result.findings.length?result.findings.length+' issues to fix':'All '+result.expected+' orders now match.'
       view.append(title)
       if(result.findings.length){
         const list=document.createElement('ul')
         for(const [reason,id] of result.findings){
           const item=document.createElement('li'),ticket=document.createElement('b')
           ticket.textContent='#'+id
           item.append(ticket,labels[reason]||meanings[reason])
           list.append(item)
         }
         view.append(list)
       }
     }catch{
       output.textContent='Unable to check the example. Try again or open the file checker.'
       return
     }
   }
   byId('ask-about-orders').hidden=!next
   manifest(next||1)
   phase=next
   output.replaceChildren(view)
   output.dataset.state=['start','issues','clear'][phase]
   button.firstElementChild.textContent=['Check the orders','Fix & recheck','Try again'][phase]
 }
}
startOrderCheck()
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
    report=FMPBatch.reconcile({expected,returned},window.fmpCheckRuns)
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
  const sampleRules=[
    ['Clean track titles','Echo Chorus Loop Piano Drums Bass Vocals Bridge Intro Verse Guitar Strings', (a,b)=>[' '+a+' |'+a.toUpperCase()+'|'+b+' ',a.toLowerCase()+'|'+b.toLowerCase()]],
    ['Extract file names','Forest River Snow Porch Beach Alley Station Cafe Sunrise Rain Storm Harbor', (a,b)=>['raw/'+a+'.jpg|edits/'+b+'.png',a+'|'+b]],
    ['Sort a guest list','Inez Miles Sam Zoe Devin Mona Rio Blake Emma Kai April Dan', (a,b)=>{const [x,y]=[a,b].sort();return [y+'|'+x+'|'+y,x+'|'+y]}],
    ['Make inventory codes','cap mug bag pin pen tag mat kit tee hat pad jar', (a,b)=>[' '+a+'|'+b+' ',a.toUpperCase()+'|'+b.toUpperCase()]],
    ['Reverse a shot list','Close Wide Drone Door Street Room Cut Fade Pan Tilt Zoom Dolly', (a,b)=>[a+'|'+b+'|Hold','Hold|'+b+'|'+a]],
    ['Remove blank stops','Hill Market Port School Park Square Plaza Cafe Gate Station Lake Garden', (a,b)=>['|'+a+'| |'+b+'|',a+'|'+b]]
  ]
  const sampleBatches=[
    ['Concert check-in','Seat',['duplicate','missing','stale']],
    ['Bakery orders','Box',['wrong','protected','missing']],
    ['Warehouse deliveries','Dock',['stale','unexpected','wrong']],
    ['School pickup','Bus',['unexpected','duplicate','protected']],
    ['Film deliveries','Take',['stale','wrong','protected','duplicate']]
  ]
  const tasks={
    protected:['protected change','Confirm the original protected value with its owner before any edits.'],
    duplicate:['duplicate','Identify the authorized return before comparing values.'],
    unexpected:['unexpected ID','Check spelling and leading zeros against the expected list.'],
    missing:['missing return','Request the missing record for the expected run.'],
    stale:['stale run','Ask for the current run and compare again before deciding whether the value is wrong.'],
    wrong:['changed value','Check the value against the trusted source.']
  }
  let lastRule,lastBatch
  function changeMethod(selected){
    const fields=methodFields()
    if((choices.length||(fields.some(Boolean)&&fields.some((v,i)=>v!==sampleMethod[i])))&&
        !confirm('Replace your current examples and test list with a practice set?'))return
    const rule=lastRule=selected||pick(sampleRules,lastRule)
    const names=shuffle(rule[1].split(' '))
    const cases=Array.from({length:6},(_,i)=>rule[2](names[i*2],names[i*2+1]))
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
    const defects=shuffle([...example[2],null,null])
    const left=['id,run,value,keep'],right=['id,run,value'],clean=right.slice()
    defects.forEach((issue,i)=>{
      const id=String(start+i),value=example[1]+' '+(i+1)
      const row=[id,'R'+version,value]
      left.push([...row,issue==='protected'].join(','))
      clean.push(row.join(','))
      if(issue==='missing')return
      if(issue==='stale')row[1]='R'+(version-1)
      if(issue==='wrong'||issue==='protected')row[2]=example[1]+' 8'
      if(issue==='unexpected')right.push((start+9)+',R'+version+','+example[1]+' 9')
      if(issue==='duplicate')right.push(row.join(','))
      right.push(row.join(','))
    })
    setExample(true,[left,right,clean].map(lines=>lines.join('\n')))
    checkBatch(false)
    return example[0]
  }
  function outcome(label,summary,question,kind='ready',extra=''){
    return {label,summary,question,kind,detail:[summary,extra].filter(Boolean).join(' ')}
  }
  function method(){
    const msg=byId('method-msg').textContent
    if(program){
      const label=byId('program').textContent
      const example=['Zoo','Ant','Zoo']
      if(program.some(op=>op==='basename'||op==='stem'))example[0]='Trip/Zoo.jpg'
      if(program.includes('trim'))example.push(' Ant ')
      if(program.includes('compact'))example.push('Tree   frog')
      if(program.includes('nonempty'))example.splice(1,0,'')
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
  function batch(){
    if(pending.size)return outcome('Reading files…','Wait for both files to finish loading.','How do the two files work?','pending')
    if(report){
      const counts={}
      for(const [type] of report.findings)counts[type]=(counts[type]||0)+1
      const head=report.expected+' expected, '+report.returned+' returned. '
      const types=Object.keys(tasks).filter(k=>counts[k])
      if(!types.length)return outcome('Explain what passed','All records match · '+head+'The files agree. Check the source separately.',
        'Choose one field for a spot check. Reply with one word only: id, run or value.','pass')
      const summary=types.map(k=>counts[k]+' '+tasks[k][0]+(counts[k]>1?'s':'')).join(' · ')
      return outcome('What should I fix first?',summary+' · '+tasks[types[0]][1],
        'Give me a short checklist based only on these issues. Start with the priority action. Do not invent IDs or claim you fixed anything.',
        'review',head+'Priority action. '+tasks[types[0]][1])
    }
    const msg=byId('csv-msg')
    if(msg.textContent&&msg.classList.contains('error'))return outcome('Explain this error',msg.textContent,
      'Explain the format error and show a correct example for that file using invented data. Keep the exact column order.','review')
    if(ref.value&&got.value)return outcome('Check & explain','Both lists are ready. The assistant sees issue counts and types only.',
      'What should I check first when these lists disagree?')
    return outcome('Show me the format',!ref.value&&!got.value?'Choose two files or try a practice batch.':!ref.value?'Add the expected list.':'Add the returned list.',
      'Show one small pair of matching CSV examples using the exact headers. Explain what keep means.')
  }
  // For a rejected rule the model may suggest a practice word, never a diagnosis.
  function explainMethod(){
    if(program){
      const ops=program.slice()
      return text=>{
        const name=text.trim().replace(/[.!]$/,'')
        const seed=/^[a-z]{3,14}$/i.test(name)&&!['name','example','test','word','anna'].includes(name.toLowerCase())?name:'Zoe'
        const duo=['Anna',seed[0].toUpperCase()+seed.slice(1).toLowerCase()].sort().reverse()
        let trial=[duo[0],duo[1],duo[0]]
        if(ops.includes('upper'))trial=trial.map(t=>t.toLowerCase())
        if(ops.some(s=>s==='basename'||s==='stem'))trial=trial.map(t=>'photos/'+t+'.jpg')
        if(ops.includes('reverse'))trial.push('Oak')
        if(ops.includes('compact'))trial[1]+='   Park'
        if(ops.includes('trim'))trial[0]=' '+trial[0]+' '
        if(ops.includes('nonempty'))trial.splice(1,0,'')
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
    const reason=methodNote.split(' Rejected steps:')[0]
    return text=>{
      const proposed=text.trim().replace(/[.!]$/,'')
      const generated=/^[a-z]{3,15}$/i.test(proposed)&&!['error','failed','test','example','word','unknown'].includes(proposed.toLowerCase())
      const word=generated?proposed.toLowerCase():'mango'
      const examples=[
        ['capitalization',word+' and '+word.toUpperCase(),'Check whether the result should keep its original case.'],
        ['spaces','“ '+word+' ” and “'+word+'”','Compare the spaces at each end.'],
        ['counts',word+'|'+word+' and '+word,'Check the treatment of blanks and repeats.'],
        ['order',word+'|lime and lime|'+word,'Check which item should come first.']
      ]
      const match=examples.find(([kind])=>reason.includes(kind))
      const advice=match?match[2]+' Try comparing '+match[1]+'.':'Compare the first different item with your original example.'
      return reason+' '+advice+' Keep the expected answer unless you find an error in it.'
    }
  }
  function explainMatch(){
    if(!report)return
    if(report.findings.length){
      const remaining=new Set(report.findings.map(([type])=>type))
      const order=Object.keys(tasks).filter(k=>remaining.has(k))
      return text=>{
        const mentions=k=>text.toLowerCase().indexOf(tasks[k][0])
        const priority=k=>mentions(k)<0?Infinity:mentions(k)
        const rest=order.slice(1).sort((a,b)=>priority(a)-priority(b))
        const note=[order[0],...rest].map((type,i)=>(i+1)+'. '+tasks[type][1])
        return note.join('\n')
      }
    }
    return text=>{
      const name=text.toLowerCase().match(/\b(id|run|value)\b/)?.[0]||'value'
      const what={id:'ID, including any leading zeros',run:'run label',value:'value'}[name]
      return 'The two files agree on the checked fields. They could still share the same mistake. Pick one record and verify its '+what+' against the original source.'
    }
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
    // Build practice rows only for a positive request with known operations.
    if(!/^(please |can you |show me how to |help me |i want to |i need to )?(sort|reverse|clean|remove|drop|trim|dedup|uppercase|lowercase|extract|capitalize|make |turn |strip |put |keep |convert |use |get )/i.test(text)||
      /\b(not|never|without|except|instead|don.t|no|descending|numeric|numbers|last|first|dates|why|explain)\b/i.test(text))return
    const steps=[
      ['trim',/\btrim|outer spaces/i],['compact',/extra spaces|condense/i],
      ['basename',/file ?names?|paths?/i],['stem',/extensions?/i],
      ['lower',/lowercase|lower case/i],['upper',/uppercase|upper case|all caps/i],
      ['nonempty',/empty|blank/i],['unique',/dedup|duplicate|repeat|unique/i],
      ['sort',/\bsort|alphabeti/i],['reverse',/\breverse/i]
    ].filter(([,pattern])=>pattern.test(text)).map(([op])=>op)
    if(!steps.length||steps.length>5||steps.includes('upper')&&steps.includes('lower')||steps.includes('sort')&&steps.includes('reverse'))return
    const label=steps.map(s=>words[s]).join(' → ')
    const rule=[label,'Amber Jade Ivory Coral Teal Plum Gold Navy Blue Pine Onyx Sage',(a,b)=>{
      const seq=steps.some(s=>s==='basename'||s==='stem')?['img/'+a+'.png','photos/'+b+'.jpg','img/'+a+'.png']:[a,b,a]
      if(steps.includes('trim'))seq[1]=' '+seq[1]+'  '
      if(steps.includes('compact'))seq[0]+='   sky'
      if(steps.includes('nonempty'))seq.splice(1,0,'')
      if(steps.includes('sort'))seq.sort().reverse()
      return [seq.join('|'),FMPMethods.transform(seq,steps).join('|')]
    }]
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

// Blood generates the bars from the published records and moves the light.
// Pointer, keyboard and assistive technology all share one range control.
;(()=>{
  const picker=byId('race-picker'),bars=all('#race-bars i')
  if(!picker||bars.length!==46)return
  for(const bar of bars)bar.style.setProperty("--gain",bar.dataset.gain)
  const seconds=n=>(n/1e6).toFixed(3)+' s'
  let last
  function inspect(){
    const i=picker.valueAsNumber-1
    if(last===i)return
    if(last!=null)bars[last].classList.remove('selected')
    bars[i].classList.add('selected')
    const [f,s,jobs,checks]=bars[i].dataset.us.split(',').map(Number)
    byId('race-number').textContent='Trial '+(i+1)+' / 46'
    byId('race-delta').textContent=seconds(s-f)+' saved'
    byId('race-fmp').textContent='FMP '+seconds(f)
    byId('race-other').textContent='Superpowers '+seconds(s)
    picker.setAttribute('aria-valuetext','Trial '+(i+1)+', '+jobs+' tasks. FMP '+seconds(f)+', Superpowers '+seconds(s)+'. '+checks+' matching checks.')
    last=i
  }
  picker.addEventListener('input',inspect)
  picker.onpointermove=e=>{
    if(e.pointerType==='mouse'&&!e.buttons){
      const r=picker.getBoundingClientRect()
      picker.value=1+Math.floor((e.clientX-r.left)/r.width*bars.length)
      inspect()
    }
  }
  inspect()
  byId('race-widget').hidden=false
})()
