// Local, original FMP checks. No remote repos, models or data are required.
import {contracts} from './contracts.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {improve} from '../skills/fmp/scripts/improve.mjs'
import {studio} from '../skills/fmp/scripts/studio.mjs'
import {comparator,originality,inspire,creativeContext} from '../skills/fmp/scripts/creative.mjs'
import {guide,principles} from '../skills/fmp/scripts/principles.mjs'
const source=n=>{
 if(!/^(?:[a-z0-9-]+|rounds\/[1-3]|evidence\/orbit-[a-z]+)$/.test(n))throw Error('Unknown example')
 return fileURLToPath(new URL('../examples/'+n+'.json',import.meta.url))
}
const load=n=>JSON.parse(readFileSync(source(n),'utf8'))
const run=(...args)=>{
 const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
 const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'})
 assert.equal(r.status,0,r.stderr)
 return JSON.parse(r.stdout)
}
contracts(26,[
 "20 primary references can all inform real guidance",
 "the same subject receives different practices for different creative goals",
 "every decision survives a clean rerun after an edit or reordered inputs",
 "process-level sequence runs preserve file order",
 "one screen separates content, appearance and transfer and never auto-approves",
 "same name cannot revive old project, attempt, environment, constraints or model evidence",
 "only affected artifact loses its prior evidence",
 "malformed, duplicate and incomplete observations cannot force a pass",
 "real observed clips improve twice and the losing route never advances",
 "reject a changed ruler, stale baseline and failed transfer"
],()=>{
 const compare=comparator()
 return {
  cli:([op,...names])=>run(op,...names.map(source)),read:load,guide:([signals,domain])=>guide(signals.join(' '),domain),
  detached:()=>{
   const all=principles(),saved=all[0].move
   all[0].move='unexpected'
   const unchanged=principles()[0].move===saved
   all[0].move=saved
   return unchanged
  },
  inspire,creativeContext,originality,stats:()=>compare.stats(),compare,
  studio:([x,r])=>studio(x,r),improve
 }
})
