// First Motion Protocol · Frank Sharpe · MIT
// The host reads the requested records and checks the production engine
// against independent labels. Blood validates the evidence and scores it.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {advise} from '../../skills/fmp/scripts/advisor.mjs'
import {reconcile} from '../../skills/fmp/scripts/reconcile.mjs'
import {casesFor,plan,sample} from './cases.mjs'

const root=process.argv[2]
if(!root)throw Error('Supply the directory containing the five recorded JSONL files')
const files={calibration:36,validation:36,reserved:72,format:32,transfer:32}
const data={models:plan.models,presets:plan.presets,seed:plan.seed}
for(const [phase,size] of Object.entries(files)){
 const lines=readFileSync(join(root,phase+'.jsonl'),'utf8').trim().split('\n')
 assert.equal(lines.length,size,phase+' is incomplete')
 data[phase]=lines.map(line=>JSON.parse(line))
}
let score
try{score=sample(3,data,32768)}
catch{throw Error('Check the model, order, original inputs, answers and times in the recorded comparisons.')}
for(const phase of Object.keys(files))for(const row of data[phase]){
 const seed=phase==='format'?1417293:phase==='transfer'?730191+row.rep*935:plan.seed
 const {batch,issues}=casesFor(row.kind,row.n,seed)
 assert.deepEqual(reconcile(batch).findings,issues)
}
for(const entry of score.summaries)for(const key of ['totalMs','medianMs'])entry[key]=+entry[key].toFixed(3)
const report=advise(464,JSON.stringify({models:plan.models,...score}),32768)
console.log(JSON.stringify(report,null,2))
