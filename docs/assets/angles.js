// First Motion Protocol · Frank Sharpe · MIT
// Each starter has three complete, hand-written takes. No model or network needed.
(()=>{
'use strict'
const $=id=>document.getElementById(id)
// All sections use the same validated examples, editor steps and help topics.
const bank=JSON.parse($('fmp-catalog').textContent)
const {names,methods}=bank
const starters=bank.starters.map(s=>[s.domain,s.prompt,...s.takes])
const situations=bank.scenes.map(s=>starters[s.slot][1])
const recipes=Object.fromEntries(bank.formats.map(f=>[f.key,f.recipes]))
const find=text=>starters.find(s=>s[1]===text.trim())
const sample=text=>!!find(text)
const domainFor=(text,plan)=>find(text)?.[0]||plan?.domain||'general'
let bag=[]
function shuffle(current){
 if(!bag.length)bag=starters.slice()
 if(bag.length===1&&bag[0][1]===current)bag=starters.slice()
 const choices=bag.filter(s=>s[1]!==current)
 const pick=choices[Math.floor(Math.random()*choices.length)]
 bag.splice(bag.indexOf(pick),1)
 return pick[1]
}

function treatments(text,plan,domain=domainFor(text,plan)){
 const starter=find(text)
 const ready=starter&&starter[0]===domain
 if(plan.scope==='preserve')return []
 const subject=text.trim().replace(/\s+/g,' ')
 const anchor=subject.length>85?subject.slice(0,82).replace(/\s+\S*$/,'')+'…':subject
 return names.map((name,i)=>{
  const [title,...parts]=ready?starter[i+2]:(recipes[domain]||recipes.general)[i]
  const rule=i?plan.directions[i].challenge.split(' Translate the principle')[0]:plan.question
  const hint=ready?methods[i]+' '+parts[0]:i===1?plan.directions[1].basis+' — '+rule:i===2?rule:methods[i]+' '+parts[0]
  const angle=ready?methods[i]+' '+parts.join(' '):[methods[i],rule,parts.join(' ')].join(' ')
  return {name,title,parts,ready:!!ready,angle,hint,anchor}
 })
}
const pair=text=>[...find(text)[2].slice(1),...find(text)[4].slice(1)]
window.fmpIdeas={bank,sample,shuffle,treatments,names,domainFor,situations,pair}


const field=$('brief'),dest=$('directions'),status=$('direction-status')
let turn=0
function clear(){++turn;dest.hidden=true;dest.replaceChildren();status.textContent=''}
field.oninput=clear
const example=field.placeholder
starters.push(['motion',example,...find(bank.bakery).slice(2)])
$('story-sample').onclick=()=>{
 if(field.value.trim()&&!sample(field.value)&&field.value!==example&&!confirm('Replace your idea with an example?'))return
 field.value=field.value.trim()?shuffle(field.value):example
 field.dispatchEvent(new Event('input',{bubbles:true}))
 $('brief-form').requestSubmit()
}
function make(tag,cls,text){
 const node=document.createElement(tag)
 node.className=cls;node.textContent=text
 return node
}
function action(label,fn){
 const b=make('button','link',label)
 b.type='button';b.onclick=fn
 return b
}
function copy(text){
 const b=action('Copy',async()=>{
   try{await navigator.clipboard.writeText(text);b.textContent='Copied'}
   catch{
    const box=make('textarea','route-copy',text)
    box.readOnly=true;box.setAttribute('aria-label','Select and copy this text')
    b.replaceWith(box);box.select()
   }
   setTimeout(()=>b.textContent='Copy',1800)
 })
 return b
}
$('brief-form').onsubmit=async e=>{
 e.preventDefault();clear()
 const id=turn,text=field.value.trim()
 if(!text){status.textContent='Add a few words about your idea first.';field.focus();return}
 try{
  const plan=await window.fmpPlan(text)
  if(id!==turn)return
  const ways=treatments(text,plan)
  const canTransfer=text.length<=700
  const edit=(i,label)=>action(label,()=>window.openFmpStudio(text,i,true))
  if(!ways.length){
   status.textContent='Keep the rest intact'
   dest.append(make('p','','Change only what you named. Keep everything else intact. Lock the parts you want to keep before rewriting.'))
   if(canTransfer)dest.append(edit(0,'Open in draft editor →'))
   dest.append(copy(text))
  }else{
   status.textContent=ways[0].ready?'Three versions of your idea':'Pick a way to develop your idea'
   const list=make('div','route-list','')
   ways.forEach(({name,title,parts,hint,angle,ready},i)=>{
    const row=make('section','route','')
    row.append(make('span','route-name',name),make('h4','',title))
    if(!ready)row.append(make('p','route-rule',i===0?plan.question:hint))
    row.append(make('p','',parts.join(' ')))
    const foot=make('div','route-actions','')
    if(canTransfer)foot.append(edit(i,ready?'Edit this version →':'Draft this way →'))
    const save=copy(text+'\n\n'+name+' · '+title+'\n'+(ready?parts.join('\n'):angle))
    save.setAttribute('aria-label','Copy '+name+' with your idea')
    foot.append(save);row.append(foot);list.append(row)
   })
   dest.append(list,make('p','route-check',plan.verification))
  }
  if(!canTransfer)dest.append(make('p','route-limit','Copy a direction with your full idea here, or shorten your idea to 700 characters to use the draft editor.'))
  dest.hidden=false
  if(!$('angles').hidden&&e.submitter&&status.getBoundingClientRect().bottom>innerHeight*.68)
    status.scrollIntoView({block:'start'})
 }catch{status.textContent='Open this page over HTTPS to explore an idea, then try again.'}
}
})()
