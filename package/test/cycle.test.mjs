import test from 'node:test'
import assert from 'node:assert/strict'
import {adapt,advance} from '../skills/fmp/scripts/dev-cycle.mjs'
import {evolve} from '../skills/fmp/scripts/dev-evolve.mjs'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'
const scope={project:'p',environment:'e',model:'m',evaluator:'g',version:'v'}
function history(states){
 const h={policy:'context',scope,goal:55,size:states.length,events:[]}
 for(const state of states){
  const next=evolve(h)
  h.events.push({scope:next.scope,policy:next.trial,state,case:'x'+h.events.length})
 }
 return h
}
const make=states=>({history:history(states),recoveries:[]})
const finish=(q,state)=>{const n=adapt(q);q.recoveries.push({case:n.case,state,revision:n.revision});return adapt(q)}
test('learn from every miss, preserve successes and first-pass denominator',()=>{
 const q=make(['verified','wrong-behavior','ineffective','regression','syntax','selection'])
 for(const method of ['trace','concrete','compatibility','structure','owner']){
  const r=adapt(q);assert.equal(r.method,method);assert.equal(r.maxProposals,1);assert.equal(r.permission,false);finish(q,'verified')
 }
 const r=adapt(q);assert.equal(r.firstPass,1);assert.equal(r.recovered,5);assert.equal(r.firstPassHit,false);assert.equal(r.action,'compare')
})
test('no retries before batch completion',()=>{const q=make(['syntax','regression']);q.history.events.pop();assert.equal(adapt(q).action,'finish-first-pass')})
for(const state of ['stale','interrupted'])test('hold on '+state,()=>{
 assert.equal(adapt(make(['ineffective',state])).action,'hold')
 const q=make(['syntax','selection']);assert.equal(finish(q,state).action,'hold')
 assert.throws(()=>finish(q,'verified'))
})
for(const change of ['scope','case','revision','repeat','extra'])test('reject wrong evidence '+change,()=>{
 const q=make(['ineffective','syntax']);finish(q,'verified')
 const e=q.recoveries[0]
 if(change==='scope')q.history.scope={...scope,model:'other'}
 else if(change==='repeat')q.recoveries.push(e)
 else e[change]='bad'
 assert.throws(()=>adapt(q))
})
function pair(states){
 const h=history(states)
 const cases=h.events.map((e,i)=>{
  const input=stamp([i]),arm=(version,state)=>({version,state,input,scope:e.scope,ms:8})
  return {id:e.case,fresh:!!(i%2),input,before:arm('old',i===1?'syntax':e.state),after:arm('new',e.state)}
 })
 return {history:h,comparison:{baseline:'old',candidate:'new',scope,cases}}
}
test('a verified gain raises next target',()=>{
 const x=advance(pair(['verified','verified','verified','syntax']))
 assert.equal(x.promoted,true);assert.equal(x.retained,'new');assert.equal(x.nextGoal,76);assert.equal(x.permission,false)
})
test('first pass floor and complete coverage',()=>{
 const q=pair(['verified','verified','syntax','syntax']);assert.equal(advance(q).promoted,false)
 const r=pair(Array(5).fill('verified'));r.comparison.cases.pop();assert.equal(advance(r).promoted,false)
})
test('promotion refuses missing, slower or substituted results',()=>{
 const q=pair(Array(4).fill('verified'));q.comparison.cases[0].after.ms=10;assert.equal(advance(q).retained,'old')
 q.comparison.cases[0].after.state='syntax';assert.throws(()=>advance(q))
})
test('protect quality at the ceiling',()=>assert.equal(advance(pair(Array(4).fill('verified'))).objective,'reduce-time-with-perfect-quality'))
