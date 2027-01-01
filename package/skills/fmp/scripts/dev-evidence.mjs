// Frank Sharpe · MIT. Bind the journal to fresh file and test fingerprints.
// The advisor prepares witnesses. The independent receipt checker rules on each.
import {taskEvidence} from './engine.mjs'
import {need,subset,worktree} from './dev-workspace.mjs'

export function checkTaskEvidence(s,rows){
 need(Array.isArray(s.tasks)&&s.tasks.length>0&&s.tasks.length<=32,'No assigned tasks')
 const tasks=s.tasks.map(({id,state,worker,red,green,spec,quality,depends,confirm,files,tests})=>({
  id,state,worker,red,green,spec,quality,depends,confirm,
  currentTests:subset(rows,tests),currentFiles:subset(rows,[...files,...tests])}))
 const {rows:proofs}=worktree(80,{tasks,baseline:s.baseline??null,finalRun:s.final??null,reviewer:s.team?.review?.by??null})
 need(proofs.length===tasks.length,'Invalid task evidence')
 for(const [i,proof] of proofs.entries()){
  const state=taskEvidence(proof)
  need(state==='checked','Recheck task '+tasks[i].id+' • '+state)
 }
 return proofs.length
}
