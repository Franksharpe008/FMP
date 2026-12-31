// FMP · MIT · Browser subset of the local inspiration guide.
(()=>{
// FMP · Frank Sharpe · MIT. Shared creative vocabulary for hooks, routing and inspiration.
const cues=[
  ['motion',/\b(animations?|motion|animate[ds]?|videos?|film|storyboard|cinematic|trailer|scene)\b/,
   'What can a viewer understand from one movement with the sound off?',
   'Change the point of view, timing and reveal. Inspect the opening, transition and last frame.'],
  ['writing',/\b(story|stories|essay|script|fiction|poems?|slogans?|speech|article|copywriting|headlines?|narrative|creative brief)\b/,
   'Which observation could only come from the speaker or setting?',
   'Change who speaks, what the reader learns first and the turn at the end. Read it aloud.'],
  ['sound',/\b(audio|sound|sonic|soundscapes?|sound design|sound effects?|music|songs?)\b/,
   'What should the listener notice when one sound disappears?',
   'Explore distinct textures, density and silence. Audition original material against the brief.'],
  ['visual',/\b(logos?|illustrations?|posters?|brand|artwork|visual|photograph|cover|identity|graphic|image)\b/,
   'Which detail from the subject could carry the whole idea without a caption?',
   'Change silhouette, focal point and composition. Check at thumbnail size and without color.'],
  ['interface',/\b(app|websites?|homepages?|landing pages?|site|interface|page|ui|dashboard|experience|layout|product)\b/,
   'Which decision should the person be able to make on their first visit?',
   'Change the first action, information order and feedback. Test the result on phone and desktop.'],
  ['software',/\b(algorithm|skill|tool|repository|code|library|agent|workflow|automation|software)\b/,
   'Which repeated human step can the implementation remove without hiding control?',
   'Compare different mechanisms and failure behavior against the same input, controls and timing.'],
  ['business',/\b(business|campaign|offer|strategy|service|operations|pitch)\b/,
   'What costly moment can the customer actually observe?',
   'Vary the promise, delivery and proof. Check feasibility and avoid invented results.']
]
const general=['general',null,'Which concrete detail makes this brief different from the last one?',
  'Vary the central idea, arrangement and how the audience takes part. Check the actual result.']
const creation=/\b(?:creat(?:e|ing)|imagine|sketch|invent|design|redesign|reimagine|brainstorm|ideate|concepts?|originality|creative direction|illustrate|animate|compose|make|build|write|develop|draft|produce)\b/i
function classify(text){
  return cues.find(([,re])=>re.test(text))||general
}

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

const field=document.querySelector('#brief'), dest=document.querySelector('#directions'), status=document.querySelector('#direction-status')
let turn=0
function clear(){++turn;dest.hidden=true;dest.replaceChildren();status.textContent=''}
field.oninput=clear
document.querySelector('#story-sample').onclick=()=>{clear();field.value=field.placeholder;field.focus()}
function line(label,text){
 const p=document.createElement('p'), s=document.createElement('strong')
 s.textContent=label+'  ';p.append(s,document.createTextNode(text));dest.append(p)
}
document.querySelector('#brief-form').onsubmit=async e=>{
 e.preventDefault();clear();const id=turn,input=field.value.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ')
 if(!input){status.textContent='Add a few words about your idea first.';field.focus();return}
 try{
 const [domain,,q,check]=classify(input)
 const seed=new DataView(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input))).getUint32(0)
 if(id!==turn)return
 const [place,angle]=prompts[seed%prompts.length]
 if(fixed.test(input)||restricted.test(input)){
  status.textContent='A focused change'
  line('Keep the brief intact.', 'Change just the requested detail, then compare everything else with the original.')
 }else{
  status.textContent='Three ways in · '+domain
  line('01   Start with a detail.',q)
  line('02   '+place+'.',angle)
  line('03   Turn it around.',twists[(seed>>>8)%twists.length])
  line('Check the result.',check)
 }
 dest.hidden=false
 }catch{status.textContent='This browser needs a secure connection. Open the HTTPS page or try the local FMP tool.'}
}

})()
