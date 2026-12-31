// Frank Sharpe · MIT. Compare existing facts without changing the receipt schema.
import {taskEvidence} from './engine.mjs'
import {need,subset} from './dev-workspace.mjs'

export function checkTaskEvidence(s,rows){
 const codes=new Map(), checked=new Set()
 const code=x=>{
  if(typeof x!=='string'||!x.trim())return 0
  if(!codes.has(x))codes.set(x,codes.size+1)
  return codes.get(x)
 }
 need(Array.isArray(s.tasks)&&s.tasks.length>0&&s.tasks.length<=32,'No assigned tasks')
 for(const t of s.tasks){
  const {red:r,green:g,spec,quality}=t
  const confirmation=s.tasks.length===1&&t.confirm===undefined?g?.snapshot:t.confirm
  const complete=t.state==='done'&&spec?.pass===true&&quality?.pass===true&&s.final?.exit===0&&
   s.baseline?.exit===0&&s.final.command===s.baseline.command&&
   !!code(s.final.command)&&!!code(r?.output)&&!!code(g?.output)&&!!code(s.final.output)&&
   r?.tests===subset(rows,t.tests)
  const state=taskEvidence([
   code(t.worker),code(spec?.by),code(quality?.by),code(s.team?.review?.by),
   code(r?.command),code(g?.command),r?.exit===1?1:2,g?.exit===0?0:2,
   code(subset(rows,[...t.files,...t.tests])),code(g?.files),code(spec?.files),code(quality?.files),
   code(s.final?.snapshot),code(confirmation),+complete,
   +(!checked.has(t.id)&&Array.isArray(t.depends)&&t.depends.every(k=>checked.has(k)))
  ])
  need(state==='checked','Recheck task '+t.id+' • '+state)
  checked.add(t.id)
 }
 return checked.size
}
