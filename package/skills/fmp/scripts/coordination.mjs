// Frank Sharpe · First Move Protocol · MIT
// Assignments and labels are coordination data, never authority or identity proof.
import {checkTaskEvidence} from './dev-evidence.mjs'
import {advise} from './advisor.mjs'
import {handoffGate} from './engine.mjs'
import {git,lineage,stamp,snapshot,need,sessionOperation,checkLiveHead,worktree} from './dev-workspace.mjs'
export function currentBranch(root){
 return worktree(78,{name:git(root,'branch','--show-current')}).value
}
export function cleanHead(root,expectedBranch){
 const status=git(root,'status','--porcelain=v2','--branch','--no-ahead-behind','--untracked-files=all','-z')
 return worktree(78,{status,expected:expectedBranch}).value
}
export function createTeam(root){
 return {branch:currentBranch(root),base:cleanHead(root)}
}
export function assertBranch(root,s){
 const branch=lineage(root,s.team.base)
 worktree(78,{name:branch||git(root,'branch','--show-current'),expected:s.team.branch??'',lineage:!!branch})
 if(!branch)git(root,'merge-base','--is-ancestor',s.team.base,'HEAD')
}
export function ticket(s,t){
 return stamp([s.team,s.revision,t.id,t.worker,t.state,t.green?.files,t.spec?.by])
}
// Keep journal entries, credentials, proof contents and file paths out of
// the scheduling call. Only this adapter can change the host-owned journal.
export function inspectBoard(s,options={}){
 const tasks=s.tasks.map(t=>({id:t.id,state:t.state,depends:t.depends,resources:t.resources,
   worker:t.worker??'',failedFirst:!!t.red}))
 const input={tasks,team:!!s.team,phase:s.phase,reviewed:s.team?.review?.pass===true,...options}
 const result=advise(28,JSON.stringify(input),65536)
 need(!result.error&&result.permission===false,result.error||'Check the board')
 return result
}
export function assign(s,assignments){
 need(Array.isArray(assignments),'Give a nonempty assignment list')
 const {selected}=inspectBoard(s,{assignments})
 // No partial claim on duplicate owners, a blocked job or bad input.
 const result=selected.map(row=>s.tasks.find(t=>t.id===row.id))
 for(const [i,t] of result.entries()){t.worker=selected[i].by;t.state='claimed'}
 return result
}
export function board(s){
 need(s?.team,'Start a team design before requesting the board')
 const {available,active,blocked,done,branchReview}=inspectBoard(s)
 const owners=active.map(({index,next})=>{
  const t=s.tasks[index]
  return {id:t.id,worker:t.worker,state:t.state,token:ticket(s,t),next}
 })
 return {revision:s.revision,phase:s.phase,branch:s.team.branch,available,active:owners,blocked,done,branchReview,permission:false}
}
function reviewPacket(root,s,checkEvidence){
 need(s.team&&s.final&&['finish','closed'].includes(s.phase),'Complete the integrated tests before branch review')
 const head=cleanHead(root,s.team.branch)
 const currentRows=snapshot(root)
 const {tasks,complete}=worktree(81,{head,tested:s.team.testedHead??'',tree:stamp(currentRows),finalRun:s.final,tasks:s.tasks},4194304)
 if(checkEvidence&&s.team.review?.pass===true)checkTaskEvidence(s,currentRows)
 const facts={base:s.team.base,head,branch:s.team.branch,design:s.design,checkedTree:s.final.snapshot,
  tasks,
  patch:git(root,'diff','--no-ext-diff','--no-textconv','--no-color','--unified=5',s.team.base,head,'--'),
  diff:git(root,'diff','--stat','--no-textconv','--no-ext-diff',s.team.base,head,'--')}
 if(process.env.FMP_OVERLAP_CHECKS==='1'){
  sessionOperation(()=>{need(currentBranch(root)===s.team.branch,'Changed review branch');checkLiveHead(root,head)},true)
 }
 return {packet:{...facts,token:stamp([facts,s.final,s.team.generation]),permission:false},complete}
}
export function branchPacket(root,s,checkEvidence=false){
 return reviewPacket(root,s,checkEvidence).packet
}
export function approvedBranch(root,s){
 if(!s.team)return
 const {packet,complete}=reviewPacket(root,s,true)
 const reviewed=s.team.review?.pass===true&&s.team.review.token===packet.token
 need(handoffGate(reviewed,complete,false)==='accept_check','A current independent branch review is required')
 return stamp([packet.token,s.team.review])
}
