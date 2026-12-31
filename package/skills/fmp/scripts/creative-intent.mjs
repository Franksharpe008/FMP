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
export function classify(text){
  return cues.find(([,re])=>re.test(text))||general
}
export function skipEntry(text){
  if(!/\b(?:fmp|first (?:move|motion) protocol|no new)\b/i.test(text))return false
  return /\b(?:keep|leave|turn|switch) (?:the )?(?:fmp|first (?:move|motion) protocol) (?:off|disabled)\b/i.test(text)||/\b(?:no need (?:for|to (?:use|run))|no|avoid|skip|disable|without|ignore|don['’]?t use|do not use|never use|don['’]?t run|do not run)\s+(?:the\s+)?(?:fmp|first (?:move|motion) protocol)\b/i.test(text)||
    /\b(?:before I mention(?:ed)? FMP|did you (?:use|run|invoke|notice|see) FMP|what did FMP (?:do|change)|was FMP (?:active|used)|no new (?:calls|tools|lookups))\b/i.test(text)
}

// A domain alone is not a request to generate. Keep reviews, repairs and account questions separate.
export function creativeIntent(raw){
  const text=raw.toLowerCase().trim().replace(/\s+/g,' ')
  return !skipEntry(text)&&creativeTokens(text)
}
export function creativeTokens(text){
  if(!text||/\b(?:do not|don t|don['’]t|never|no need to) (?:create|generate|write|design|make|build|brainstorm|animate)\b/.test(text))return false
  if(/^(?:how do|is the|where is|do you know|is there)\b/.test(text))return false
  const requested=creation.test(text)
  if(!requested&&/^(?:should i|do i need to|can i (?:open|install|download)|how (?:did|does|is)|why|when|where|who|tell me about|what (?:is|does|was|did)|will|are there)\b/.test(text))return false
  if(/\b(?:check|proofread|fix)\b.{0,60}\b(?:typos?|spelling|grammar)\b/.test(text)&&!/\b(?:poster|logo|animation)\b/.test(text))return false
  if(/\b(?:creative brief|brainstorm(?:ing)?|inspiration|creative direction|concepts?|ideate|reimagine|design a)\b/.test(text))return true
  const [domain]=classify(text)
  if(['software','business'].includes(domain))return /\b(?:invent|design|brainstorm|create|reimagine|creative)\b/.test(text)&&!(/\b(?:install|fix|repair|debug|review|bug)\b/.test(text))
  if(['motion','sound','writing','visual','interface'].includes(domain)){
    if(/\b(?:install|uninstall|debug|download|compiler|traceback|bug|crash|regression)\b/.test(text)&&!requested)return false
    if(requested||/\bplan (?:a |an |the |two )/.test(text))return !/\b(?:install|uninstall)\b/.test(text)
    // A second request can contain a review verb unrelated to the creative deliverable.
    const conjunction=text.indexOf(' and ')
    if(conjunction>0&&/^(?:i (?:want|need) |give me |we need |please )/.test(text)){
      const first=text.slice(0,conjunction)
      if(classify(first)[0]===domain&&!/\b(?:review|verify|check|debug|inspect|compare|repair|fix)\b/.test(first))return true
    }
    // Short noun-phrase briefs still count. Avoid treating a passing mention as a request.
    return /^(?:a |an |the |my |our |please |i (?:want|need) |give me |we need |new |some |three |two |\d+ )/.test(text)&&
      !/\b(?:review|verify|check|debug|inspect|compare|repair|fix)\b/.test(text)||
      /\b(?:poster|logo|website|artwork|music|animation|storyboard|short story|illustration|poem|headline|design)\b/.test(text)&&
      !/\b(?:review|inspect|verify|check|compare)\b/.test(text)
  }
  return requested&&/\b(?:creative|unique|original|novel)\b/.test(text)
}
