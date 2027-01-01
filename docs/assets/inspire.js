// FMP direct-file compatibility planner · Frank Sharpe · MIT. Used when the local binary cannot be fetched.
(()=>{'use strict'
const entries=[{"repo":"morluto/rea","source":"https://github.com/morluto/rea/blob/main/README.md#L29-L33","role":"brief","move":"Separate what the audience can see from what you inferred.","check":"Which part has no direct observation?","domains":["writing","visual","motion"],"signals":["observation","reference","evidence","inspect"]},{"repo":"openclaw/openclaw","source":"https://docs.openclaw.ai/concepts/queue","role":"method","move":"Separate independent drafts and keep one owner for each shared output.","check":"Can a second task mix work across projects?","domains":["business","software"],"signals":["session","conflicting","parallel","revisions"]},{"repo":"obra/superpowers","source":"https://github.com/obra/superpowers","role":"check","move":"Compare distinct approaches against a passing control.","check":"Which previously working example could this break?","domains":["general","software","business"],"signals":["requirements","alternatives","prototype","revise"]},{"repo":"NousResearch/hermes-agent","source":"https://hermesagent.com/docs/user-guide/features/skills","role":"brief","move":"Choose a single relevant practice before expanding the context.","check":"Can the agent decline an irrelevant suggestion?","domains":["general","software"],"signals":["skills","context","advice","lesson"]},{"repo":"torvalds/linux","source":"https://docs.kernel.org/core-api/workqueue.html","role":"check","move":"Keep the final sequence stable even when early work finishes late.","check":"Does the result change if checks arrive out of order?","domains":["software","motion"],"signals":["order","sequence","frames","dependencies"]},{"repo":"react/react","source":"https://react.dev/learn/choosing-the-state-structure","role":"brief","move":"Keep the facts fixed while changing the first thing a person sees or does.","check":"Do all directions reflect a changed brief?","domains":["interface","visual","general"],"signals":["state","content","components","layout"]},{"repo":"anomalyco/opencode","source":"https://opencode.ai/docs/snapshots","role":"check","move":"Make a reversible alternative and preserve the last working result.","check":"Can you recover after a bad edit?","domains":["software","business"],"signals":["rollback","previous","restore","undo"]},{"repo":"firecrawl/firecrawl","source":"https://docs.firecrawl.dev/features/scrape","role":"brief","move":"Compare what the words promise with the first thing visible.","check":"Does each required view have evidence from the same revision?","domains":["interface","writing","visual"],"signals":["page","screen","image","text","capture"]},{"repo":"n8n-io/n8n","source":"https://docs.n8n.io/hosting/scaling/queue-mode/","role":"method","move":"Make each handoff small and traceable to its exact attempt.","check":"Could an old response pass after a restart?","domains":["software","business"],"signals":["workflow","batch","queue","job"]},{"repo":"anthropics/skills","source":"https://github.com/anthropics/skills","role":"method","move":"Give each specialty a clear trigger and an explicit way to invoke it.","check":"Does routine maintenance skip creative exploration?","domains":["writing","general","software"],"signals":["skill","specialist","instructions","trigger"]},{"repo":"microsoft/markitdown","source":"https://github.com/microsoft/markitdown","role":"brief","move":"Extract the key fact, exception and order of the source before changing form.","check":"Does the new form preserve the essential relationship?","domains":["writing","business"],"signals":["document","report","table","brief"]},{"repo":"tensorflow/tensorflow","source":"https://www.tensorflow.org/guide/data_performance","role":"method","move":"Prepare only the next independent input while the current one is checked.","check":"Is the added preparation cheaper than the wait it removes?","domains":["motion","sound","software"],"signals":["pipeline","stream","prefetch","speed"]},{"repo":"microsoft/vscode","source":"https://code.visualstudio.com/api/references/activation-events","role":"check","move":"Match the intended action before loading a specialized review.","check":"Does the same file type get a different check for a different task?","domains":["software","interface"],"signals":["event","editor","file","relevant"]},{"repo":"ollama/ollama","source":"https://docs.ollama.com/capabilities/structured-outputs","role":"check","move":"Require evidence with every pass, fail or unknown.","check":"Could a valid-looking answer cite the wrong attempt?","domains":["software","writing","business"],"signals":["schema","format","response","model"]},{"repo":"flutter/flutter","source":"https://docs.flutter.dev/ui/layout/constraints","role":"check","move":"Try the narrowest screen or most restrictive format first.","check":"What happens with a longer label or smaller surface?","domains":["interface","visual"],"signals":["mobile","phone","viewport","responsive"]},{"repo":"huggingface/transformers","source":"https://huggingface.co/docs/transformers/en/pipeline_tutorial","role":"method","move":"Keep the same test when switching the model or tool.","check":"Did the evaluator, device or profile change?","domains":["software","sound","writing"],"signals":["model","device","pipeline","profile"]},{"repo":"github/spec-kit","source":"https://github.com/github/spec-kit","role":"brief","move":"Write the acceptance condition before preparing alternatives.","check":"Can a candidate change what counts as success?","domains":["software","general","business"],"signals":["specification","acceptance","test","constraint"]},{"repo":"Comfy-Org/ComfyUI","source":"https://docs.comfy.org/custom-nodes/backend/server_overview","role":"method","move":"Change one visual or sensory relationship while preserving unaffected work.","check":"Does the partial recheck agree with a clean pass?","domains":["visual","motion","sound"],"signals":["graph","frame","render","cache","animation"]},{"repo":"langchain-ai/langchain","source":"https://docs.langchain.com/oss/python/langchain/middleware/custom","role":"check","move":"Measure the complete task including selection, verification and retries.","check":"How much time remains saved when setup is included?","domains":["general","software","sound"],"signals":["agent","latency","overhead","retry"]},{"repo":"vercel/next.js","source":"https://github.com/vercel/next.js/blob/canary/docs/01-app/01-getting-started/05-server-and-client-components.mdx","role":"method","move":"Find the smallest interaction that changes the outcome. Keep the rest stable.","check":"Can the person complete the task with fewer active controls?","domains":["interface","visual"],"signals":["website","interaction","interactive","button"]}]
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
function classify(text){
  return cues.find(([,re])=>re.test(text))||general
}

const profiles=[
 ['3D motion',/\b(?:3d|three[ .-]?js|webgl|blender)\b/i],
 ['animation',/\b(?:animation|motion|animat(?:e|ed|ing)|storyboard|vfx)\b/i],
 ['sound design',/\b(?:sound design|sound effects?|sfx|web audio|audio synthesis|foley|soundscapes?)\b/i],
 ['music',/\b(?:music|songwriting|composition|midi|composer)\b/i],
 ['writing',/\b(?:writing|copywriting|copywriter|editorial|fiction|poetry|screenplay|headlines?)\b/i],
 ['visual design',/\b(?:visual design|illustrat(?:or|ion|e)|posters?|typography|logos?|graphic design|art direction)\b/i],
 ['interface design',/\b(?:ui|ux|interfaces?|web design|websites?|front[ -]?end|accessibility)\b/i],
 ['software',/\b(?:engineering|software|coding|development)\b/i],
 ['business',/\b(?:business|marketing|sales|operations)\b/i]
]
function needs(domain,task,audible){
  const spatial=profiles[0][1].test(task)
  if(domain==='motion')return [spatial?'3D motion':'animation',...(audible?['sound design']:[])]
  if(domain==='sound')return [/\b(?:music|songs?|compose|melody)\b/.test(task)?'music':'sound design']
  if(domain==='visual')return [spatial?'3D motion':'visual design']
  if(domain==='interface')return ['interface design']
  if(domain==='general')return []
  return [domain]
}

const reason={
 '3D motion':'Check depth and silhouette through the reveal.',
 animation:'Check anticipation, movement and the final pose.',
 'sound design':'Line up the sound with the visible change.',
 music:'Check phrasing and dynamics against the intended mood.',
 writing:'Test the opening against the promise of the brief.',
 'visual design':'Check the focal point at thumbnail size.',
 'interface design':'Test the first action on a narrow screen.',
 software:'Check the changed behavior and protect existing paths.',
 business:'Connect the claim to a verifiable customer outcome.'
}
function guidance(specialties){
  return specialties.map(specialty=>({specialty,why:reason[specialty]}))
}

function make(digest){const catalog=()=>entries; let byRole
function guide(text,domain,variation=0){
  const words=new Set(text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[])
  // Only group the fixed catalog. Never retain prompts, candidate scores or user data.
  byRole??=['brief','method','check'].map(role=>catalog().filter(p=>p.role===role))
  return byRole.map(pool=>{
    const score=p=>{
      let n=p.domains.includes(domain)?3:0
      for(const w of p.signals)if(words.has(w))n+=5
      return n
    }
    if(variation===0){
      // The first pass needs only the highest-scoring band, with the existing tie rule.
      let best=-1
      const leaders=[]
      for(const p of pool){
        const value=score(p)
        if(value>best){best=value;leaders.length=0}
        if(value===best)leaders.push(p)
      }
      let top=leaders[0]
      if(leaders.length>1){
        let stamp=digest(text+' '+top.repo)
        for(let i=1;i<leaders.length;i++){
          const next=digest(text+' '+leaders[i].repo)
          if(next.localeCompare(stamp)<0){top=leaders[i];stamp=next}
        }
      }
      const {role,repo,move,check,source}=top
      return {role,repo,move,check,source}
    }
    const role=pool[0].role
    const candidates=pool.map(p=>({p,score:score(p),tie:null}))
    const meaningful=candidates.filter(c=>c.score>0)
    const list=meaningful.length?meaningful:candidates
    // Only break ties within the requested score band. Never expose the shared catalog.
    list.sort((a,b)=>b.score-a.score)
    const index=variation%list.length
    const tier=list.filter(c=>c.score===list[index].score)
    const skip=list.indexOf(tier[0])
    if(tier.length>1){
      for(const c of tier)c.tie=digest(text+' '+c.p.repo)
      tier.sort((a,b)=>a.tie.localeCompare(b.tie))
    }
    const {p}=tier[index-skip]
    return {role,repo:p.repo,move:p.move,check:p.check,source:p.source}
  })
}

const need=(ok,m)=>{if(!ok) throw Error(m)}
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
function inspire(brief,variation=0){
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

return inspire}
async function plan(brief,variation=0){
 const input=brief.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ')
 const encoder=new TextEncoder(), hashes=new Map()
 await Promise.all([input,...entries.map(p=>input+' '+p.repo)].map(async key=>{
   const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(key)))
   hashes.set(key,Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''))
 }))
 return make(k=>hashes.get(k))(brief,variation)
}
window.fmpFilePlan=plan
})()
