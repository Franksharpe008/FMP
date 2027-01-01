// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {readFileSync} from 'node:fs'
import {assess,digest,select} from '../skills/fmp/scripts/engine.mjs'
import {domains} from '../skills/fmp/scripts/cases.mjs'
contracts(25,[
 "Orbit • 72 export timings, four MP4 hashes and 24 conservative pairs reconcile",
 "Blender • both FAST-to-bulk reviews match the captured timing arrays and controls",
 "Forge • independent drawing and two-path export records remain distinct",
 "Ollama • keep the CSV regression and failed cases, recall only the matching profile"
],{
 read:name=>{
  if(!/^[a-z0-9][a-z0-9.-]+$/.test(name))throw Error('Invalid evidence key')
  return JSON.parse(readFileSync(new URL('../examples/evidence/'+name+'.json',import.meta.url),'utf8'))
 },
 assess,
 digest:rows=>digest(JSON.stringify(rows)),
 examples:id=>domains[id].inputs,
 chosen:({card,profile,id})=>{
  const answer=select(domains[id].ask,[card],profile)
  return answer===card?'self':answer===null?'none':'other'
 }
})
