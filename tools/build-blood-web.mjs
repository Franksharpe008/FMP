// FMP · Frank Sharpe · MIT. Generate the offline browser comparison from the released engine.
// Keep the site offline after loading. No fetch of a separate runtime or upload of ideas.
import {readFileSync,writeFileSync} from 'node:fs'
const scripts=new URL('../package/skills/fmp/scripts/',import.meta.url)
const source=readFileSync(new URL('creative.mjs',scripts),'utf8')
const engine=readFileSync(new URL('engine.mjs',scripts),'utf8')
const wasm=readFileSync(new URL('engine.wasm',scripts))
const take=(s,start,end)=>{
  const a=s.indexOf(start),b=s.indexOf(end,a)
  if(a<0||b<0)throw Error('Check the browser comparison against the current CLI source')
  return s.slice(a,b).replaceAll('export ','')
}
const fields=take(source,'const need=',"// The host provides")
const compare=take(source,'const words=s=>','// A comparison session')
const memory=take(engine,'const view =','function key(').replace('core.blood_alloc','ready().blood_alloc')
const review=take(engine,'export function creativeReview','export function studioGate')
function connect(){
  window.fmpCsvEngine=ready
  window.fmpRecordIndex=recordIndex
  const form=document.getElementById('compare-form')
  const result=document.getElementById('compare-result')
  const entries=[...form.querySelectorAll('textarea')]
  // This page always has at most one prior take and a single proposal.
  // Keep the full receipt and revision cache out of the offline bundle.
  function compare(prior,current,locked,id,other){
    const engine=ready()
    function encode(parts){
      need(parts.length===3&&parts.every(x=>valid(x)),'Check all three descriptions.')
      return {fields:parts.map(x=>new Set(words(x))),text:[]}
    }
    const now=encode(current)
    const bits=prior?creativePairs()(encode(prior),now):-1
    const mask=axes.reduce((n,_,i)=>locked[i]?n|(1<<i):n,0)
    const verdict=engine.draft_comparison(bits,mask)
    need(verdict>=0,'Could not compare these drafts')
    const shared=axes.filter((_,i)=>verdict&(1<<i))
    const issues=(verdict>>3)===1?[{with:other,kind:'prior work',shared,repeatedExcerpt:false}]:[]
    const reasons=prior?[]:['No prior work supplied']
    if(locked.filter(Boolean).length>=2)reasons.push('Too few free dimensions')
    reasons.push('Brief fit needs review')
    return {id,status:issues.length?'revise':'review',issues,reasons}
  }
  window.reviewFmpDraft=(prior,current,locks)=>compare(prior,current,locks,'current','prior')
  const pick=document.getElementById('pick-ending')
  const clear=()=>{result.classList.remove('error');result.textContent='';pick.hidden=true}
  for(const [i,key] of ['take-a','take-b'].entries())document.getElementById(key).onclick=()=>{
    const parts=entries.slice(i*3,i*3+3).map(e=>e.value.trim())
    if(!parts.every(v=>valid(v)))return form.requestSubmit()
    const film=document.getElementById('film-brief')?.textContent
    const brief=film||('Make a short film about '+parts[0]+'. End with '+parts[2]).slice(0,700)
    window.openFmpStudio(brief,0,true,parts)
  }
  const report=(text,bad=false)=>{result.classList.toggle('error',bad);result.textContent=text}
  form.addEventListener('input',clear)
  form.addEventListener('invalid',clear,true)
  const idea=key=>axes.map((_,i)=>document.getElementById('idea-'+key+'-'+i).value.trim())
  const names={idea:'subject',structure:'sequence',mechanism:'cause of the reveal'}
  document.getElementById('compare-reset').onclick=()=>{form.reset();clear();form.requestSubmit()}
  document.getElementById('compare-clear').onclick=()=>{entries.forEach(x=>{x.value=''});clear();entries[0].focus()}
  const endings=new Map([
    ['A green doorway',['A customer steps outside carrying a steaming pastry','A hand flips the open sign']],
    ['The street is pitch black. A paper bag glides along the pavement.',['A tray of pastries rolls through the hatch into the waiting hands of the night shift.','A hatch flips up, spilling light and flour onto the street.']],
    ['A lighthouse on an empty coast',['The tide draws back and reveals a runway of stranded stars.','Light from their decks draws a path home']],
    ['A silver teaspoon',['An unseen hand lifts the spoon, revealing a ship reflected in its bowl.','The plug lifts and the boat vanishes']],
    ['A streak of red paint',['The streak bends around a corner and draws a second track for the last runner.','The first runner tears through the wet paint']]
  ])
  document.getElementById('compare-change').onclick=()=>{
    const field=entries[5],choices=endings.get(entries[3].value)
    if(!choices||!choices.includes(field.value)){
      document.querySelector('#blood .aid-suggest').click()
      document.querySelector('#blood .aid-panel').scrollIntoView({block:'center'})
      return
    }
    field.value=choices[1-choices.indexOf(field.value)]
    field.dispatchEvent(new Event('input',{bubbles:true}))
    form.requestSubmit()
    result.scrollIntoView({block:'center'})
  }
  form.onsubmit=e=>{
    e.preventDefault();clear()
    const blank=entries.find(el=>!valid(el.value))
    if(blank){report('Describe each part in a few words before comparing.',true);blank.focus();return}
    try{
      // The visitor judges fit. No claim about the brief is supplied to the engine.
      const row=compare(idea(0),idea(1),[],'b','a')
      pick.hidden=false
      if(row.status==='revise'){
        const parts=row.issues[0].shared.map(k=>names[k])
        const list=parts.length===3?'subject, sequence and cause of the reveal':parts.join(' and ')
        report('Blood flagged '+parts.length+' of 3 matches. Both ideas share the same '+list+'. Change what happens or why, then run the check again.',true)
      }else{
        report('No repeated pair flagged. Read both endings again. Would someone watching in silence understand the difference?')
      }
    }catch{report('The Blood check could not run. Try the local FMP originality command.',true)}
  }
}
const output=[
  '// Generated by tools/build-blood-web.mjs from the FMP engine and comparator. Frank Sharpe · MIT.',
  "(()=>{\n'use strict'\nlet core",
  "function ready(){if(!core){const data=Uint8Array.from(atob('"+wasm.toString('base64')+"'),c=>c.charCodeAt(0));const w=new WebAssembly.Instance(new WebAssembly.Module(data)).exports;w.__wasm_call_ctors?.();core=w}return core}",
  fields,memory,compare,review.replace('core.creative_review','ready().creative_review'),connect.toString(),'connect()','})()',''
].join('\n')
writeFileSync(new URL('../docs/assets/blood.js',import.meta.url),output)
writeFileSync(new URL('../docs/assets/batch.js',import.meta.url),readFileSync(new URL('batch.cjs',scripts)))
