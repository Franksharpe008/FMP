// Local, original FMP checks. No remote repos, models or data are required.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {improve} from '../skills/fmp/scripts/improve.mjs'
import {studio} from '../skills/fmp/scripts/studio.mjs'
import {comparator,originality,inspire,creativeContext} from '../skills/fmp/scripts/creative.mjs'
import {guide,principles} from '../skills/fmp/scripts/principles.mjs'
const source=n=>fileURLToPath(new URL('../examples/'+n+'.json',import.meta.url))
const load=n=>JSON.parse(readFileSync(source(n),'utf8'))
const plan=()=>load('studio'),reports=()=>load('studio-observations')
const trials=()=>[1,2,3].map(n=>load('rounds/'+n))
const run=(...args)=>{
 const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
 const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'})
 assert.equal(r.status,0,r.stderr)
 return JSON.parse(r.stdout)
}
test('20 primary references can all inform real guidance',()=>{
 const all=run('principles')
 assert.equal(all.length,20)
 assert.equal(new Set(all.map(x=>x.repo)).size,20)
 for(const p of all){
  assert.ok(p.source.startsWith('https://')&&p.observation&&p.check&&p.move)
  assert.ok(guide(p.signals.join(' '),p.domains[0]).some(x=>x.repo===p.repo),p.repo)
 }
 all[0].move='unexpected'
 assert.notEqual(principles()[0].move,'unexpected')
})
test('the same subject receives different practices for different creative goals',()=>{
 const a=inspire('Design a mobile dashboard with interactive controls')
 const b=inspire('Create an animation for the dashboard comparing render speed')
 assert.equal(a.practices.length,3)
 assert.notDeepEqual(a.practices,b.practices)
 assert.ok(b.practices.some(x=>x.repo==='Comfy-Org/ComfyUI'))
 assert.ok(a.practices.some(x=>x.repo==='flutter/flutter'))
 assert.deepEqual(inspire('Resize the poster').practices,[])
 assert.equal(creativeContext('Fix the dashboard typo'),'')
})
test('every decision survives a clean rerun after an edit or reordered inputs',()=>{
 const compare=comparator(),x=plan()
 const same=()=>assert.deepEqual(compare(x),originality(x))
 same();same();assert.equal(compare.stats().evaluated,0)
 x.directions[1].structure='A new opening'
 same();assert.equal(compare.stats().evaluated,3)
 x.directions[0].fitsBrief=false
 same();assert.equal(compare.stats().evaluated,0)
 x.directions.reverse();same()
 x.references[0].excerpt='This is a new excerpt of exactly eight words'
 x.directions[2].excerpt=x.references[0].excerpt
 same();x.locked=['mechanism'];x.required={mechanism:'preserve this'};same()
 x.references=[];same()
 x.directions.pop();same()
})
test('process-level sequence runs preserve file order',()=>{
 const files=['originality','studio','originality']
 const r=run('originality',...files.map(source))
 assert.deepEqual(r.map(x=>x.revision),[1,2,3])
 for(let i=0;i<3;i++)assert.deepEqual(r[i].rows,originality(load(files[i])).rows)
})
test('one screen separates content, appearance and transfer and never auto-approves',()=>{
 const r=run('studio',source('studio'),source('studio-observations'))
 assert.deepEqual(r.rows.map(x=>x.status),['revise','ready for human review','revise'])
 assert.deepEqual(r.rows[2].failed,['visible'])
 assert.deepEqual(r.rows[2].missing,['extra'])
 assert.deepEqual(r.rows,studio(plan(),reports().reverse()).rows)
 assert.equal(studio(plan(),[]).rows[1].status,'needs evidence')
})
test('same name cannot revive old project, attempt, environment, constraints or model evidence',()=>{
 const patches=[{project:'other'},{attempt:'next'},{environment:'New device'},{profile:'other-model'},
 {brief:'A different brief'},{required:{structure:'new'}},{references:[]}]
 for(const patch of patches){
   const r=studio({...plan(),...patch},reports())
   assert.equal(r.stale,8);assert.ok(r.rows.every(x=>x.passed.length===0))
 }
 const c=plan()
 c.checks[1].criterion='Check the new device'
 assert.equal(studio(c,reports()).stale,8)
})
test('only affected artifact loses its prior evidence',()=>{
 const x=plan()
 x.directions[1].revision='board-reworked'
 const r=studio(x,reports())
 assert.equal(r.stale,3)
 assert.equal(r.rows[1].status,'needs evidence')
 assert.deepEqual(r.rows[2].failed,['visible'])
})
test('malformed, duplicate and incomplete observations cannot force a pass',()=>{
 const x=reports()
 assert.throws(()=>studio(plan(),[...x,x[0]]),/Duplicate/)
 x[3].result='unknown'
 assert.equal(studio(plan(),x).rows[1].status,'needs evidence')
 x[3].result='maybe'
 assert.throws(()=>studio(plan(),x))
 assert.throws(()=>studio({...plan(),checks:plan().checks.slice(0,2)},[]))
})
test('real observed clips improve twice and the losing route never advances',()=>{
 const r=run('improve',...['rounds/1','rounds/2','rounds/3'].map(source))
 assert.deepEqual(r.rounds.map(x=>x.retained),[1,1,3])
 assert.deepEqual(r.rounds.map(x=>x.comparedTo),[0,1,1])
 assert.ok(r.timeRatio>13&&r.timeRatio<13.1)
 const all=trials()
 for(const [idx,key] of ['race','small','medium','fresh'].entries()){
  const raw=load('evidence/orbit-'+key)
  for(const [trial,from,to] of [[all[0],'baseline','orbit'],[all[1],'orbit','baseline'],[all[2],'orbit','direct']]){
    const c=[...trial.cases,trial.fresh][idx]
    assert.deepEqual(c.input,[raw.width,...raw.range])
    for(const [i,run] of c.runs.entries()){
      for(const [side,v] of [['before',from],['after',to]]){
        const rec=raw.runs.find(x=>x.pair===i+1&&x.variant===v)
        assert.equal(rec.ms,run[side+'Ms']);assert.equal(rec.sha256,run[side])
      }
    }
  }
 }
})
test('reject a changed ruler, stale baseline and failed transfer',()=>{
 const [one,two,three]=trials()
 assert.throws(()=>improve([one,one]),/Stale baseline/)
 const changed=structuredClone(two)
 changed.fresh.expected='different'
 assert.throws(()=>improve([one,changed]),/same task/)
 three.fresh.runs[1].after='not the approved output'
 const r=improve([one,two,three])
 assert.equal(r.retainedRound,1)
 assert.equal(r.consecutiveMisses,2)
 assert.match(r.next,/Pause/)
 assert.deepEqual(r.rounds[2].broken,['fresh'])
})
