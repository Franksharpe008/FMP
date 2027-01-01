// First Move Protocol · Frank Sharpe · MIT
// Inspect only a supplied excerpt. Never evaluate source or import project code.
import {digest,assess} from './engine.mjs'
import {memoryPolicy} from './memory-port.mjs'
function need(x,message){if(!x)throw Error(message)}
function inspect(language,text){
  need(typeof text==='string'&&text.trim()&&Buffer.byteLength(text)<=65536&&!text.includes('\0'),'Provide a short source excerpt.')
  const cleaned=text.replace(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\x60(?:\\.|[^\x60\\])*\x60/g,' ').replace(['python','ruby'].includes(language)?/#.*/g:/\/\/.*/g,'')
  return {id:digest(text),text:cleaned.replace(/\s+/gu,' ').replace(/[^\x00-\x7f]/g,'\x7f')}
}
export function adapt(job){
  need(job&&typeof job==='object'&&!Array.isArray(job)&&Object.keys(job).every(k=>['language','source','candidate','evidence'].includes(k)),'Unexpected task fields.')
  need(typeof job.language==='string'&&/^[a-zA-Z0-9#+._-]{1,40}$/.test(job.language),'Use a short language name.')
  const language=job.language.toLowerCase()
  const before=inspect(language,job.source)
  const after=Object.hasOwn(job,'candidate')?inspect(language,job.candidate):null
  const review=verdict=>memoryPolicy(74,{language,before,after,verdict})
  if(!Object.hasOwn(job,'evidence'))return review()
  const t=job.evidence
  need(after&&after.id!==before.id&&t?.sourceId===before.id&&t.candidateId===after.id&&t.language===language,'Source, candidate or runtime changed. Measure again.')
  need(t.fresh&&Array.isArray(t.cases)&&t.cases.length>=3,'Need three measured inputs and a separate reserved input.')
  need([...t.cases,t.fresh].every(c=>Array.isArray(c.runs)&&c.runs.length>=3&&c.runs.every(r=>Number.isFinite(r.beforeMs)&&r.beforeMs>0&&Number.isFinite(r.afterMs)&&r.afterMs>0)),'Measure both methods at least three times per input.')
  const verdict=assess({id:'adapt',lesson:'Recheck the measured candidate against new examples.',tags:['source','runtime'],cases:t.cases,fresh:t.fresh})
  return review(verdict)
}
