// Check recorded data without launching a renderer, a model or any network request.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {assess,digest,select} from '../skills/fmp/scripts/engine.mjs'
import {domains} from '../skills/fmp/scripts/cases.mjs'
const load=name=>JSON.parse(readFileSync(new URL('../examples/evidence/'+name+'.json',import.meta.url),'utf8'))
const median=values=>{
  const v=[...values].sort((a,b)=>a-b)
  return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2
}
const validTime=n=>assert.ok(Number.isFinite(n)&&n>0)
const allCases=trial=>[...trial.cases,trial.fresh]
function speed(trial,repeats) {
  const n=repeats*3
  const result=assess(trial)
  assert.equal(result.decision,'speed improved')
  assert.deepEqual(result.evidence,{cases:3,repeats,pairs:n,before:n,after:n,fixed:0,regressed:0,faster:n,freshPassed:true})
}

// Per case, pin the measured [round, path, ms] sequence and the MP4 digest separately.
// These are regression fixtures. New measurements belong in a separate directory.
const orbit=[
  ['race',640,7,'d1c9da5dd46db859823bd1a6aec4dea36ff6b3077ebed4a1bd9e066e2721ac6e','1a06a6ba7525b8b1365f293584dd9fc92bc0e4b2893762b351e7b57cc5861bdf'],
  ['small',480,12,'5ede57be5bc72a2e7e21a6cc3fa3100df6a9d8e989f474a763b35e3b6c90b10e','97e2195f80248b6221814ed70b655694d8d5eab8fec39b31e406995969771631'],
  ['medium',768,45,'382caf2ed909a97b13a266ff722ffea6080c2c46269d97af1ed6b45ffbe88774','6d4690ecaf344e6a4ed8e7fe2c1d389ebaf8de7259f5f621a80a582436d2d5ea'],
  ['fresh',704,72,'a4ba4fd288cf1b5bce8ffd21c7b39a5e956804ff34766b4c78a0395b72819fba','30e8f34597cc36d26227676e1fb5f9576b9ee436f26890aae162e4d096637727']
]
test('Orbit • 72 export timings, four MP4 hashes and 24 conservative pairs reconcile',()=>{
  const graded=load('orbit')
  speed(graded,6)
  for (const [i,[name,width,start,timingHash,mp4]] of orbit.entries()) {
    const raw=load('orbit-'+name)
    assert.equal(raw.units,'ms')
    assert.equal(raw.width,width)
    assert.deepEqual(raw.range,[start,start+15])
    assert.equal(raw.runs.length,18)
    assert.equal(digest(JSON.stringify(raw.runs.map(r=>[r.pair,r.variant,r.ms]))),timingHash,name)
    for (const r of raw.runs) {
      validTime(r.ms)
      assert.equal(r.matched_frames,16)
      assert.equal(r.identical,true)
      assert.equal(r.sha256,mp4)
    }
    const orders=new Set(),runs=[]
    for(let round=1;round<=6;round++){
      const group=raw.runs.filter(x=>x.pair===round)
      orders.add(group.map(x=>x.variant).join('/'))
      const g=Object.fromEntries(group.map(x=>[x.variant,x]))
      assert.deepEqual(Object.keys(g).sort(),['baseline','direct','orbit'])
      runs.push({before:g.orbit.sha256,after:g.direct.sha256,beforeMs:g.orbit.ms,afterMs:g.direct.ms})
    }
    assert.equal(orders.size,6)
    assert.deepEqual(allCases(graded)[i],{id:'orbit-'+name,input:[width,...raw.range],expected:mp4,runs})
    const get=variant=>median(raw.runs.filter(r=>r.variant===variant).map(r=>r.ms))
    assert.deepEqual(raw.medians,{baseline:get('baseline'),orbit:get('orbit'),direct:get('direct')})
    for (const k of ['baseline','orbit']) assert.equal(raw.ratios[k],get(k)/get('direct'))
  }
})
test('Blender • both FAST-to-bulk reviews match the captured timing arrays and controls',()=>{
  const control=load('blender-raw')
  for(const suffix of ['','-repeat']){
    const raw=load('blender-raw'+suffix), trial=load('blender'+suffix)
    speed(trial,3)
    assert.deepEqual(raw.data.map(x=>x.keys),[240,720,2160,1440])
    for(const [i,row] of raw.data.entries()){
      assert.equal(row.samples,(row.keys-1)*4+1)
      assert.match(row.digest,/^[a-f0-9]{64}$/)
      assert.equal(row.digest,control.data[i].digest)
      for(const method of ['regular','fast','bulk']){
        assert.equal(row.ms[method].length,3)
        row.ms[method].forEach(validTime)
        assert.equal(row.medians[method],median(row.ms[method]))
      }
      assert.deepEqual(allCases(trial)[i],{id:'keys-'+row.keys,input:row.keys,expected:true,
        runs:row.ms.fast.map((ms,j)=>({before:true,after:true,beforeMs:ms,afterMs:row.ms.bulk[j]}))})
    }
  }
})
test('Forge • independent drawing and two-path export records remain distinct',()=>{
  const original=load('forge')
  for(const suffix of ['','-repeat']){
    const draw=load('forge'+suffix), exp=load('export'+suffix)
    speed(draw,3)
    for(const [i,c] of allCases(draw).entries()){
      assert.deepEqual(c.input,allCases(original)[i].input)
      assert.equal(c.expected,allCases(original)[i].expected)
      assert.match(c.expected,/^[a-f0-9]{64}$/)
    }
    assert.equal(exp.runs.length,6)
    for(const r of exp.runs){validTime(r.seconds);assert.equal(r.matched_frames,16)}
    const times=k=>exp.runs.filter(r=>r.variant===k).map(r=>r.seconds)
    assert.equal(times('baseline').length,3)
    assert.equal(times('orbit').length,3)
    assert.equal(exp.ratio,median(times('baseline'))/median(times('orbit')))
  }
})
test('Ollama • keep the CSV regression and failed cases, recall only the matching profile',()=>{
  for(const [model,id,before,after,decision] of [
    ['qwen3:4b','business',2,2,'unresolved error'],
    ['qwen3:4b','animation',0,1,'unresolved error'],
    ['qwen3:4b','coding',2,3,'accuracy improved'],
    ['pluely-liquid:2.6b','business',2,3,'accuracy improved'],
    ['pluely-liquid:2.6b','animation',0,1,'unresolved error'],
    ['pluely-liquid:2.6b','coding',3,2,'regression']
  ]){
    const t=load(model.replace(':','-')+'-'+id), result=assess(t)
    assert.equal(t.profile,model)
    assert.equal(t.id,id)
    assert.deepEqual(t.cases.map(x=>[x.input,x.expected]),domains[id].inputs.slice(0,3))
    assert.deepEqual([result.evidence.before,result.evidence.after,result.decision],[before,after,decision])
    assert.equal(result.eligible,decision==='accuracy improved')
    const fourth=result.eligible?t.fresh:t.fallback
    assert.deepEqual([fourth.input,fourth.expected],domains[id].inputs[3])
    if(result.eligible) assert.equal(result.evidence.freshPassed,true)
    else assert.equal(fourth.used,null)
    assert.equal(select(domains[id].ask,[result],model),result.eligible?result:null)
    assert.equal(select(domains[id].ask,[result],'default'),null)
  }
})
