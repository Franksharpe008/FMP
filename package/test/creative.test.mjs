import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inspire,originality,creativeContext} from '../skills/fmp/scripts/creative.mjs'
import {creativeReview} from '../skills/fmp/scripts/engine.mjs'
const fixture=()=>JSON.parse(readFileSync(new URL('../examples/originality.json',import.meta.url)))
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const call=(cwd,args,input='')=>{
  const p=spawnSync(process.execPath,[cli,...args],{cwd,input,encoding:'utf8',env:{...process.env,FMP_HOME:join(cwd,'memory')}})
  assert.equal(p.status,0,p.stderr)
  return JSON.parse(p.stdout)
}
test('creative exploration is seeded, variable and domain-aware',()=>{
  for(const [subject,expected] of [['animation','motion'],['poster','visual'],['app','interface'],['story','writing'],['workflow','software'],['campaign','business'],['soundscape','sound']]){
    const q='Create a fresh '+subject
    const plan=inspire(q)
    assert.equal(plan.domain,expected)
    assert.deepEqual(inspire(q),plan)
    assert.notDeepEqual(inspire(q,1).directions,plan.directions)
    assert.equal(plan.directions.length,3)
    assert.match(creativeContext(q),/FMP creative/)
  }
  assert.throws(()=>inspire(' '))
  assert.throws(()=>inspire('make a new concept',-1))
})
test('leave maintenance, fixed style and unrelated work alone',()=>{
  for(const q of ['Create a CSV file','Debug the app','Fix the design typo','Explain the design of my app',
    'Create a website but keep the existing layout','Resize the poster','When is lunch?',
    'Benchmark the render','Write a script to install the package'])assert.equal(creativeContext(q),'',q)
})
test('a surface change is flagged and fresh concepts stay separate',()=>{
  const rows=originality(fixture()).rows
  assert.deepEqual(rows.map(r=>r.status),['revise',...Array(3).fill('no overlap flagged')])
  assert.equal(rows[0].issues[0].with,'old-demo')
  assert.equal(creativeReview(3,2,false,true),'revise')
  assert.equal(creativeReview(2,1,false,true),'clear')
})
test('a repeated excerpt and a duplicated alternative both surface',()=>{
  const f=fixture()
  f.directions[1].excerpt='The report says every order made it through the system today!'
  f.directions.push({...f.directions[2],id:'duplicate',mechanism:'change the font'})
  const r=originality(f).rows
  assert.equal(r[1].issues[0].repeatedExcerpt,true)
  assert.equal(r[2].issues[0].with,'duplicate')
  assert.equal(r.at(-1).issues[0].with,'printing-press')
  assert.equal(r[3].issues.length,0)
})
test('required structure is preserved and unknowns never become proof',()=>{
  const f=fixture()
  f.directions=f.directions.slice(1,2)
  const d=f.directions[0]
  const result=()=>originality(f).rows[0].status
  f.locked=['structure']
  f.required={structure:d.structure}
  assert.equal(result(),'no overlap flagged')
  f.required.structure='different'
  assert.equal(result(),'review')
  f.required.structure=d.structure
  f.locked.push('mechanism')
  f.required.mechanism=d.mechanism
  assert.equal(result(),'review')
  f.locked=[]
  delete d.fitsBrief
  assert.equal(result(),'review')
  d.fitsBrief=false
  assert.equal(result(),'revise')
  d.fitsBrief=true
  f.references=[]
  assert.equal(result(),'review')
  f.directions.push(d)
  assert.throws(result)
})
test('CLI and prompt hook add guidance without saving creative briefs',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'fmp-creative-'))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const prompt='Create an original motion poster experiment-marker-522'
  const a=call(cwd,['inspire','1'],prompt)
  assert.equal(a.variation,1)
  const s=call(cwd,['start'],prompt)
  const ev=call(cwd,['hook'],JSON.stringify({hook_event_name:'UserPromptSubmit',prompt,cwd}))
  assert.equal(s.context,ev.hookSpecificOutput.additionalContext)
  assert.match(s.context,/FMP creative check/)
  assert.doesNotMatch(s.context,/experiment-marker-522/)
  const example=fileURLToPath(new URL('../examples/originality.json',import.meta.url))
  assert.equal(call(cwd,['originality',example]).rows[0].status,'revise')
  assert.deepEqual(readdirSync(cwd),[])
})
