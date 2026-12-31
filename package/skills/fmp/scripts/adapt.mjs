// First Move Protocol · Frank Sharpe · MIT
// Inspect only a supplied excerpt. Never evaluate source or import project code.
import {digest,assess} from './engine.mjs'
const rules={
  python:[/\bfor\s+\w+\s+in\s+/,/\bif\s+\w+\s+(?:not\s+)?in\s+\w+/,/\b(?:set|frozenset)\s*\(/,'Build a set outside the loop.'],
  javascript:[/\b(?:for\s*\(|filter\s*\(|map\s*\()/,/\.(?:includes|indexOf)\s*\(/,/\bnew\s+Set\s*\(/,'Build one Set and check has inside the loop.'],
  ruby:[/\b(?:each|select|reject|map)\s*(?:do|\{)/,/\.include\?\s*\(?/,/\.to_set\b|\bSet\.new\b/,'Build a Set once and use include? on the set.'],
  'c++':[/\bfor\s*\(/,/\b(?:std::)?find\s*\(/,/\b(?:std::)?unordered_set\s*</,'Build std::unordered_set once and use count or contains.'],
  rust:[/\bfor\s+\w+\s+in\s+|\.filter\s*\(/,/\.contains\s*\(/,/\bHashSet\b/,'Build a HashSet once and check membership by reference.'],
  swift:[/\bfor\s+\w+\s+in\s+|\.filter\s*\{/,/\.contains\s*\(/,/\bSet\s*[(<]/,'Build one Set and call contains on it.']
}
function need(x,message){if(!x)throw Error(message)}
function inspect(language,text){
  need(typeof text==='string'&&text.trim()&&Buffer.byteLength(text)<=65536&&!text.includes('\0'),'Provide a short source excerpt.')
  const id=digest(text)
  if(!Object.hasOwn(rules,language))return {id,signal:'unknown'}
  const [loop,find,index,idea]=rules[language]
  const cleaned=text.replace(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\x60(?:\\.|[^\x60\\])*\x60/g,' ').replace(['python','ruby'].includes(language)?/#.*/g:/\/\/.*/g,'')
  if(index.test(cleaned))return {id,signal:'index present'}
  const first=cleaned.search(loop)
  if(first<0||!find.test(cleaned.slice(first)))return {id,signal:'no matching pattern'}
  return {id,signal:'possible repeated lookup',idea}
}
export function adapt(job){
  need(job&&typeof job==='object'&&!Array.isArray(job)&&Object.keys(job).every(k=>['language','source','candidate','evidence'].includes(k)),'Unexpected task fields.')
  need(typeof job.language==='string'&&/^[a-zA-Z0-9#+._-]{1,40}$/.test(job.language),'Use a short language name.')
  const language=job.language.toLowerCase()
  const before=inspect(language,job.source)
  const after=Object.hasOwn(job,'candidate')?inspect(language,job.candidate):null
  const out={language,before,after,automaticEdits:false,decision:'unverified',eligible:false,
   next:before.idea?'Check equality, leading zeros, duplicates, stable order and index memory. Include index construction in the timings.':'Use a profiler or language-native test to identify a candidate. Supply paired observations.'}
  if(!Object.hasOwn(job,'evidence'))return out
  const t=job.evidence
  need(after&&after.id!==before.id&&t?.sourceId===before.id&&t.candidateId===after.id&&t.language===language,'Source, candidate or runtime changed. Measure again.')
  need(t.fresh&&Array.isArray(t.cases)&&t.cases.length>=3,'Need three measured inputs and a separate reserved input.')
  need([...t.cases,t.fresh].every(c=>Array.isArray(c.runs)&&c.runs.length>=3&&c.runs.every(r=>Number.isFinite(r.beforeMs)&&r.beforeMs>0&&Number.isFinite(r.afterMs)&&r.afterMs>0)),'Measure both methods at least three times per input.')
  const verdict=assess({id:'adapt',lesson:'Recheck the measured candidate against new examples.',tags:['source','runtime'],cases:t.cases,fresh:t.fresh})
  return {...out,decision:verdict.decision,eligible:verdict.eligible,evidence:verdict.evidence,
    next:verdict.eligible?'Eligible only for these measurements. Review memory, full workflow cost and scope before use.':'Keep the original. Inspect regressions and measure another approach.'}
}
