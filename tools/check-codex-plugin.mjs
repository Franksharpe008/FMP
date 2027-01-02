#!/usr/bin/env node
// Usage: node smoke.mjs /absolute/or/relative/path/to/command.mjs
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {realpathSync} from 'node:fs'

assert(process.argv[2], 'Supply a command script path')
const script = realpathSync(process.argv[2])
let passed = 0
function invoke(command, data, reject = false) {
  const input = typeof data === 'string' ? data : JSON.stringify(data)
  const r = spawnSync(process.execPath, [script, command], {input, encoding:'utf8', timeout:10000})
  if (r.error) throw r.error
  const label = command + ' #' + (passed+1) + ' ' + r.stderr.slice(0,250)
  assert.equal(r.signal, null, label)
  if (reject) {
    assert(r.status > 0, label + ' should have rejected this input')
    passed++
    return
  }
  assert.equal(r.status, 0, label)
  const result = JSON.parse(r.stdout)
  passed++
  return result
}
const refuse = (command, data) => invoke(command, data, true)
const job = (id, resource, requires=[]) => ({id, state:'open', resource, requires})
const team = {queue:[job('copy','page'), job('art','logo')], slots:2, overlapMs:1200, overheadMs:90}
function plan(changes, mode) {
  const r = invoke('plan', {...team,...changes})
  assert.equal(r.permission, false)
  assert.equal(r.mode, mode)
  assert.deepEqual(r.jobs, mode === 'consider-parallel' ? ['copy','art'] : [])
}
plan({}, 'consider-parallel')
plan({queue:[job('copy','page'), job('art','page')]}, 'solo')
plan({queue:[job('copy','page'), job('art','logo',['copy'])]}, 'solo')
plan({worker:true}, 'solo')
plan({overlapMs:90}, 'solo')
refuse('plan', {...team, queue:[job('a','one',['b']), job('b','two',['a'])]})

const work = {run:'r02', version:'v2', artifact:'logo2'}
const proof = {...work, author:'designer', by:'reviewer', checks:{render:true}, expires:50}
const row = {id:'art', work, proof, human:false, tests:['render'], needs:[]}
const batch = {batch:'demo', protocol:'fmp/readiness/1', revision:2, now:40, items:[row]}
function check(changes, state, reason, mode) {
  const current = {...batch, items:[{...row,...changes}]}
  const receipt = invoke('check', current)
  assert.equal(receipt.protocol, 'fmp/readiness-result/1')
  assert.equal(receipt.permission, false)
  assert.deepEqual(receipt.results, [{id:'art', state, reason}])
  plan({evidence:{current, receipt}}, mode)
  return receipt
}
const stale = check({proof:{...proof,version:'v1'}}, 'recheck','version','hold')
refuse('plan', {...team, evidence:{current:batch, receipt:stale}})
const fresh = check({}, 'ready','complete','consider-parallel')
assert.notEqual(stale.input, fresh.input)
check({proof:null}, 'recheck','no-proof','hold')
check({human:true}, 'review','human','review')
check({proof:{...proof,artifact:'competitor'}}, 'recheck','artifact','hold')
check({proof:{...proof,run:'r01'}}, 'recheck','run','hold')
check({proof:{...proof,by:proof.author}}, 'recheck','reviewer','hold')
check({proof:{...proof,checks:{render:false}}}, 'recheck','checks','hold')
check({proof:{...proof,expires:40}}, 'recheck','expired','hold')
refuse('check', {...batch,items:[row,row]})
refuse('check', {...batch,permission:true})

const prices = {rows:[['locked','NE',80],['update','NE',80],['other','SW',80],['new','NE',95]],
  region:'NE', old:80, new:100, protected:['locked']}
const input = {prices}
const answer = {prices:[80,100,80,95]}
for (const [source,candidate] of [['recovery',{prices:[100,100,80,95]}],['agreed',answer],['local',undefined]]) {
  assert.deepEqual(invoke('prices',{input,candidate}), {state:'checked', source, answer,
    kept:source==='agreed'?['prices']:[], repaired:source==='recovery'?['prices']:[], discarded:false})
}
refuse('prices', {input:{prices:{...prices,protected:['absent']}}})
refuse('prices', {input:{prices:{...prices,rows:[prices.rows[0],prices.rows[0]]}}})
refuse('prices', {input:{frames:{first:1,last:7,step:1}}})
refuse('prices', {input:{prices,frames:{first:1,last:7,step:1}}})
for (const command of ['plan','check','prices']) {
  refuse(command, '{"broken":')
  refuse(command, {})
}
console.log(passed + ' plugin command checks passed')
