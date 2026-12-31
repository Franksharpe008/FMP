// FMP · MIT · Browser subset of the local inspiration guide.
(()=>{
const field=document.querySelector('#brief'), dest=document.querySelector('#directions'), status=document.querySelector('#direction-status')
let turn=0
function clear(){++turn;dest.hidden=true;dest.replaceChildren();status.textContent=''}
field.oninput=clear
const example=field.placeholder
document.querySelector('#story-sample').onclick=()=>{clear();field.value=example;field.focus()}
function line(label,text){
 const p=document.createElement('p'), s=document.createElement('strong')
 s.textContent=label+'  ';p.append(s,document.createTextNode(text));dest.append(p)
}
document.querySelector('#brief-form').onsubmit=async e=>{
 e.preventDefault();clear();const id=turn,input=field.value.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ')
 if(!input){status.textContent='Add a few words about your idea first.';field.focus();return}
 try{
 const plan=await window.fmpPlan(field.value)
 if(id!==turn)return
 if(plan.scope==='preserve'){
  status.textContent='A focused change'
  line('Keep the brief intact.', 'Change just the requested detail, then compare everything else with the original.')
 }else{
  status.textContent='Three ways in · '+plan.domain
  line('01   Start with a detail.',plan.question)
  line('02   '+plan.directions[1].basis+'.',plan.directions[1].challenge)
  line('03   Turn it around.',plan.directions[2].challenge)
  line('Check the result.',plan.verification)
 }
 const draft=document.createElement('button')
 draft.type='button';draft.className='link';draft.textContent='Take this brief to the AI studio →'
 draft.onclick=()=>window.openFmpStudio(field.value)
 dest.append(draft)
 dest.hidden=false
 }catch{status.textContent='This browser needs a secure connection. Open the HTTPS page or try the local FMP tool.'}
}

})()
