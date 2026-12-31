import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import make from '../skills/fmp/scripts/methods.cjs'
import {digest,stableJSON} from '../skills/fmp/scripts/engine.mjs'
const {examples,holdout}=JSON.parse(readFileSync(new URL('../examples/discovery/labels.json',import.meta.url)))
const page=make(JSON.stringify)
const cli=make(x=>digest(stableJSON(x)))
test('browser and CLI derive the same method without showing it the reserved labels',()=>{
  const proposed=page.propose(examples,holdout)
  assert.ok(proposed.passed)
  assert.deepEqual(proposed,cli.propose(examples,holdout))
  const changed=structuredClone(holdout)
  changed[0].expected=['different']
  const rejected=page.propose(examples,changed)
  assert.deepEqual(rejected.program,proposed.program)
  assert.equal(rejected.passed,false)
  assert.deepEqual(rejected.failed,[0])
  assert.throws(()=>page.propose(examples,[holdout[0],examples[0]]),/different input/)
})
test('an exact prior method is tried once and still faces new constraints',()=>{
  const {program}=cli.propose(examples,holdout)
  const direct=cli.search(examples,new Set(),program,Infinity)
  assert.deepEqual(direct,{program,evaluated:1})
  const blocked=cli.search(examples,new Set(['lower']),program,Infinity)
  assert.equal(blocked.program,undefined)
})
test('an already correct input needs no operations and ambiguous evidence is visible',()=>{
  const identity=[...examples,...holdout].map(r=>({input:r.input,expected:r.input}))
  const r=page.propose(identity.slice(0,3),identity.slice(3))
  assert.deepEqual(r.program,[])
  assert.equal(r.evaluated,0)
  assert.ok(page.propose(examples,holdout).question)
  assert.throws(()=>page.transform(['x'],['toString']))
})
