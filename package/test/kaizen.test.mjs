import test from 'node:test'
import assert from 'node:assert/strict'
import {evolve,compareTrial} from '../skills/fmp/scripts/dev-evolve.mjs'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'
const scope={project:'sample',model:'local',environment:'linux',evaluator:'g1',version:'1'}
const batch=()=>({scope,policy:'context',goal:55,size:20,events:[]})
function add(q,state){const v=evolve(q);q.events.push({scope:v.scope,policy:v.trial,state,case:'i'+q.events.length});return evolve(q)}
test('landmark rises after verified outcomes, speed follows perfection',()=>{
 for(const k of [10,11,12,20]){
  const q=batch()
  for(let i=0;i<20;i++)add(q,i<k?'verified':'ineffective')
  const v=evolve(q)
  assert.equal(v.hit,k>=11)
  assert.equal(v.nextGoal,k===20?100:k>=11?k*5+1:55)
  assert.equal(v.objective.startsWith('reduce-time'),k===20)
  assert.equal(v.permission,false)
 }
})
test('switch tactics immediately but retain the incumbent',()=>{
 const q=batch()
 for(const [x,y]of [['ineffective','anchor'],['wrong-behavior','caller'],['regression','preserve'],['selection','scope']]){
  const v=add(q,x);assert.equal(v.trial,y);assert.equal(v.accepted,'context')
 }
 assert.equal(add(q,'stale').action,'hold');assert.throws(()=>add(q,'verified'))
})
test('no duplicate case, hidden feedback or wrong scope',()=>{
 for(const fn of [q=>q.events.push(q.events[0]),q=>q.scope={...q.scope,project:'different'},q=>q.events[0].edits=[],q=>q.events[0].policy='anchor']){
  const q=batch();add(q,'verified');fn(q);assert.throws(()=>evolve(q))
 }
})
function make(){
 const bind=evolve(batch()).scope
 const cases=Array.from({length:4},(_,i)=>{
  const input=stamp([i]);const entry={scope:bind,input,state:'verified'}
  return {id:'C'+i,input,fresh:i>=2,before:{...entry,ms:11,version:'a'},after:{...entry,ms:10,version:'b'}}
 })
 return {baseline:'a',candidate:'b',cases,scope}
}
test('candidate must beat last verified version on new data',()=>{
 const m=make();assert.equal(compareTrial(m).retained,'b')
 m.cases[1].after.ms=11.01
 assert.equal(compareTrial(m).retained,'a')
 m.cases.forEach(c=>c.after.ms=11)
 assert.equal(compareTrial(m).keep,false)
 m.cases[3].before.state='ineffective'
 assert.equal(compareTrial(m).keep,true)
 m.cases[1].after.state='wrong-behavior'
 assert.equal(compareTrial(m).keep,false)
})
for(const issue of ['missing','corrupt','duplicate','model','stale','time','version','fresh','no-holdout']){
 test('stop invalid comparison '+issue,()=>{
  const m=make();const a=m.cases[0].after
  if(issue==='missing')delete a.state
  if(issue==='corrupt')a.input=stamp([888])
  if(issue==='duplicate')m.cases[2]=m.cases[3]
  if(issue==='model')m.scope={...m.scope,model:'different'}
  if(issue==='version')a.version='old'
  if(issue==='time')a.ms=0
  if(issue==='fresh')m.cases[0].fresh=1
  if(issue==='no-holdout')m.cases[2].fresh=false
  if(issue==='stale'){a.state='stale';assert.equal(compareTrial(m).keep,false);return}
  assert.throws(()=>compareTrial(m))
 })
}
