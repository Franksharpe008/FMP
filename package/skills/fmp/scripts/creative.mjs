// Frank Sharpe · MIT. Private by default. The agent makes and inspects the work.
import {needs,guidance} from './specialists.mjs'
import {guide} from './principles.mjs'
import {creativeReview,creativePairs,digest} from './engine.mjs'
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const axes=['idea','structure','mechanism']
import {classify,skipEntry,creativeIntent} from './creative-intent.mjs'
export {skipEntry} from './creative-intent.mjs'
const prompts=[
  ['A repair bench','Show the evidence of a fault before explaining how it happened.'],
  ['A field notebook','Organize the work around one precise observation and its exception.'],
  ['A relay exchange','Make the transfer of responsibility visible at the instant it changes hands.'],
  ['A museum conservation lab','Use a small surviving detail to reveal how a larger whole was put together.'],
  ['A kitchen during service','Let simultaneous preparations converge on one decisive moment.'],
  ['A transit interchange','Make a choice visible by showing where two routes diverge and meet again.'],
  ['A rehearsal','Show how one small adjustment changes the behavior of the whole group.'],
  ['A tide chart','Let a repeating pattern reveal the one event that breaks it.']
]
const twists=[
  'Remove the most predictable element. Replace its function with a detail from the brief.',
  'Start with the consequence. Let the audience discover the cause through an action.',
  'Change who has control. Let the person usually watching make the decisive choice.',
  'Show the exception first. Make the usual case clear by comparison.'
]
// A narrow edit takes precedence over a generic invitation to create.
const restricted=/\b(?:(?:leave|keep) (?:[\w-]+ ){1,5}(?:untouched|unchanged|intact|as is)|(?:change|edit|update|replace|adjust|correct) only (?:the |this |that )?[\w-]+|only (?:change|edit|update|replace|adjust|correct)\b|(?:change|edit|update|replace|adjust|correct) (?:the |this |that )?(?:[\w-]+ ){1,3}only|(?:do not|don['’]t) (?:alter|touch|modify|redesign|change))\b/i
const fixed=/\b(?:typo|proofread|resiz(?:e|ing)|re-?encode|transcode|bug ?fix|debug|install|benchmark|keep (?:the )?(?:same|existing|original)|exactly as|do not (?:design|change|redesign)|no redesign|color only|colour only|preserve (?:the )?(?:design|layout|style|brand)|without (?:changing|redesigning))\b/i
const craftChecks={
  motion:'Can you follow the reveal with the sound off?',
  writing:'What detail makes the last line feel earned?',
  visual:'Does the idea survive as a small silhouette?',
  interface:'Can a first-time visitor find the next action?',
  sound:'Is the change audible at low volume?'
}
function practices(input,domain,variation){
  const list=guide(input,domain,variation)
  // Keep attribution and provenance intact. The applied check comes from FMP.
  if(craftChecks[domain]){
    list[2]={...list[2],sourceCheck:list[2].check,check:craftChecks[domain],checkAuthor:'FMP'}
  }
  return list
}
export function inspire(brief,variation=0){
  need(typeof brief==='string' && brief.trim().length>0 && brief.length<=32768,'Give a short creative brief via stdin')
  need(Number.isInteger(variation)&&variation>=0&&variation<10000,'Variation must be an integer from 0 to 9999')
  const input=brief.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ')
  const [domain,,question,verification]=classify(input)
  const seed=parseInt(digest(input).slice(0,8),16)
  const [field,principle]=prompts[(seed+variation)%prompts.length]
  // Workspace boundaries still apply. They do not freeze a separate new design.
  const constraints=input.replace(/\b(?:keep|leave) (?:(?:my|our|the|all|your) )*(?:existing|other|unrelated) projects? (?:intact|untouched|unchanged|as is)\b/g,' ')
  const preserve=fixed.test(constraints)||restricted.test(constraints)
  const crossChecks=[]
  if(!preserve&&domain==='motion'){
    if(/\b(?:visual|3d|three\.js|illustration|character|silhouette)\b/.test(input))crossChecks.push('Find the detail that reads without a caption. Test its silhouette.')
    if(/\b(?:audio|sound effects?|sounds?|music|sonic)\b/.test(input)&&!/\b(?:silent|no sound|no audio(?! before)|sound off|without (?:audio|sound))\b/.test(input))
      crossChecks.push('Tie a sound to the turning point. Check timing and muted playback.')
  }
  const specialties=preserve?[]:needs(domain,input,crossChecks.some(v=>v.includes('muted playback')))
  return {domain,specialties,complements:guidance(specialties),...(crossChecks.length?{crossChecks}:{}),scope:preserve?'preserve':'explore',variation,question,
    practices:preserve?[]:practices(input,domain,variation),
    directions:preserve?[]:[
      {basis:'Subject',challenge:'Build the first direction from a real detail the brief supplies. '+question},
      {basis:field,challenge:principle+' Translate the principle into the work without copying the look.'},
      {basis:'Inversion',challenge:twists[((seed>>>8)+variation)%twists.length]}],
    verification,limits:'These are starting questions. Compare the actual work with relevant examples before selecting.'}
}
export function creativeContext(text){
  const s=text.slice(0,32768).trim()
  if(text.length>32768||!creativeIntent(s))return ''
  const plan=inspire(s)
  if(plan.scope==='preserve')return ''
  if(/^\s*(?:what|why|who|how (?:did|does|is)|explain|review|compare|analyze|describe)\b/i.test(s))return ''
  return inspirationCue(plan)
}
// Output only static vocabulary. A reference identifies guidance, never a user or a tool run.
export function inspirationCue(plan){
  if(plan.scope==='preserve')return 'Preserve the specified constraints. Check the requested detail and leave the rest intact.'
  const [brief,method,check]=plan.practices
  const [,parallel,reverse]=plan.directions
  const support=plan.specialties.length?'Use available '+plan.specialties.join(' and ')+' skills.':''
  const parts=['Compare three routes.',support,plan.specialties.length>1?'Keep timing with one owner.':'',
    plan.question,parallel.challenge.split(' Translate the principle')[0],reverse.challenge,
    brief.move,method.move,check.check,plan.verification,...(plan.crossChecks||[]),
    'If reporting, cite a choice and check.'].filter(Boolean)
  // Keep the two host prompts compact. The structured plan retains all source practices.
  if(parts.join(' ').length>619&&parts.includes(brief.move))parts.splice(parts.indexOf(brief.move),1)
  // An explicit brainstorm can request one output. Compare internally and
  // give the decision and its concrete check priority over optional prompts.
  if(plan.brainstorm){
    const {cue,first,compare}=plan.brainstorm
    const attempt=compare.find(p=>p.mechanism===first).attempt
    const priority=cue.startsWith('Return one')?'Return one recommendation only. ':''
    for(const optional of [brief.move,parallel.challenge.split(' Translate the principle')[0]]){
      if(parts.join(' ').length+cue.length<600)break
      if(parts.includes(optional))parts.splice(parts.indexOf(optional),1)
    }
    for(const extra of [cue,priority+attempt,priority+'Test the cost of '+first+'.',priority.trim()]){
      if(extra&&parts.join(' ').length+extra.length<611){parts.splice(1,0,extra);break}
    }
  }
  const ref=digest(JSON.stringify(parts)).slice(0,10)
  return 'FMP creative check '+ref+'. '+parts.join(' ')
}
const words=s=>s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]
function valid(v,max=300) {
  return typeof v==='string' && v.length<=max && words(v).length>0
}
// A comparison session owns its own previous revision. No disk or global cache.
// Only immutable text features survive across revisions, never verdicts or requirements.
function point(x,prev){
  const {idea,structure,mechanism,excerpt}=x
  if(prev && prev.idea===idea && prev.structure===structure && prev.mechanism===mechanism &&
      prev.excerpt===excerpt)return prev
  const fields=axes.map(k=>{
    const value=x[k]
    need(typeof value==='string' && value.length<=300,'Each entry needs an idea, structure and mechanism')
    const terms=new Set(words(value))
    need(terms.size>0,'Empty creative dimension')
    return terms
  })
  if(excerpt!==undefined)need(valid(excerpt,4096),'Use a short, nonempty excerpt')
  return {idea,structure,mechanism,excerpt,fields,text:excerpt===undefined?[]:words(excerpt),pairs:new WeakMap()}
}
function compare(a,b,stats,match){
  let pair=a.pairs.get(b)
  if(pair){stats.reused++;return pair}
  stats.evaluated++
  const bits=match(a,b)
  pair={mask:bits&7,sameText:Boolean(bits&8)}
  a.pairs.set(b,pair)
  b.pairs.set(a,pair)
  return pair
}
export function comparator(){
  let previous=new Map(),metrics={}
  function check(input){
    const {references=[],directions,locked=[],brief}=input
    need(valid(brief,2000),'Supply a brief')
    need(Array.isArray(references)&&references.length<=48,'Use at most 48 prior examples')
    need(Array.isArray(directions)&&directions.length>=1&&directions.length<=12,'Use 1–12 proposed directions')
    need(Array.isArray(locked)&&new Set(locked).size===locked.length&&locked.every(x=>axes.includes(x)),'Unknown or repeated locked dimension')
    need(locked.every(k=>valid(input.required?.[k])),'Give required values for locked dimensions')
    const open=axes.filter(k=>!locked.includes(k)),current=new Map(),all=[...references,...directions]
    const allowed=axes.reduce((m,k,i)=>open.includes(k)?m|(1<<i):m,0)
    const stats={evaluated:0,reused:0}
    for(const x of all){
      need(x&&typeof x.id==='string'&&/^[a-z0-9][a-z0-9_-]{0,59}$/i.test(x.id)&&!current.has(x.id),'Use distinct short IDs')
      current.set(x.id,point(x,previous.get(x.id)))
    }
    const match=creativePairs()
    const required=locked.length?{fields:axes.map(k=>new Set(locked.includes(k)?words(input.required[k]):[])),text:[]}:null
    const rows=directions.map(d=>{
      need(d.fitsBrief===undefined||typeof d.fitsBrief==='boolean','fitsBrief must be true, false or omitted')
      const issues=[],reasons=[],a=current.get(d.id)
      if(!references.length)reasons.push('No prior work supplied')
      if(open.length<2)reasons.push('Too few free dimensions')
      if(d.fitsBrief!==true)reasons.push(d.fitsBrief===false?'Fails the brief':'Brief fit needs review')
      const kept=required?match(a,required):0
      const missingLock=locked.filter(k=>!(kept&(1<<axes.indexOf(k))))
      if(missingLock.length)reasons.push('Check required '+missingLock.join(', '))
      let revise=creativeReview(open.length,0,false,d.fitsBrief)==='revise'
      for(let i=0;i<all.length;i++){
        const x=all[i]
        if(x===d)continue
        const {mask,sameText}=compare(a,current.get(x.id),stats,match)
        const hits=mask&allowed
        const count=(hits&1)+((hits>>1)&1)+(hits>>2)
        if(creativeReview(open.length,count,sameText,true)==='revise'){
          issues.push({with:x.id,kind:i<references.length?'prior work':'alternative',
            shared:axes.filter((k,j)=>hits&(1<<j)),repeatedExcerpt:sameText})
          revise=true
        }
      }
      return {id:d.id,status:revise?'revise':reasons.length?'review':'no overlap flagged',reasons,issues}
    })
    previous=current
    metrics=stats
    return {comparedWith:references.length,freeDimensions:open,rows,
      limit:'Local comparison of supplied descriptions and optional excerpts. No global originality, rights or quality determination.'}
  }
  check.stats=()=>({...metrics})
  return check
}
export const originality=input=>comparator()(input)
