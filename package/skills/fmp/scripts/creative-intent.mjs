import {advise} from './advisor.mjs'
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
export function classify(text){
  return cues.find(([,re])=>re.test(text))||general
}
export function skipEntry(text){return advise(0,text)}
export function creativeIntent(text){return advise(3,text)}
export const creativeTokens=creativeIntent
