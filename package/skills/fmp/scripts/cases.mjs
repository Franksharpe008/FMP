// Frank Sharpe · MIT. Blood supplies the synthetic inputs and answer keys.
// Exercise the original JavaScript methods independently on each task.
import {memoryPolicy} from './memory-port.mjs'
export const domains=memoryPolicy(670,null)
Object.assign(domains.business,{
    before: a=>new Set(a.filter(s=>s.endsWith(' done')).map(s=>s.split(' ')[0].replace(/^0+/,''))).size,
    after: a=>new Set(a.filter(s=>s.endsWith(' done')).map(s=>s.split(' ')[0])).size
})
Object.assign(domains.animation,{
    before:([start,duration,fps])=>duration*fps,
    after:([start,duration,fps])=>start+duration*fps-1
})
Object.assign(domains.coding,{
    before:a=>a.filter(x=>x.endsWith('.csv')).length,
    after:a=>a.filter(x=>x.toLowerCase().endsWith('.csv')).length
})
export function fixture(domain) {
  const d=domains[domain]
  return {id:domain,tags:d.tags,lesson:d.lesson,profile:'default',
    cases:d.inputs.slice(0,3).map(([input,expected],i)=>({id:'case-'+i,input,expected,
      runs:[{before:d.before(input),after:d.after(input)}]}))}
}
