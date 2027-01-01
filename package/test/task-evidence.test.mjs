import {contracts} from './contracts.mjs'
import {taskEvidence} from '../skills/fmp/scripts/engine.mjs'
import {writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {teamProject} from './team-fixture.mjs'

function fixture(t,i){
 if(i===1)return {taskEvidence}
 const {write,save,send,shared}=teamProject(t)
 let file,raw
 return {
  ...shared,save:()=>save('Repair'),
  run:({phase,id,body})=>send(['run',phase,...(id?[id]:[]),'--',process.execPath,id?'new.cjs':'legacy.cjs'],body),
  multiply:()=>{write('math.cjs','module.exports=x=>x*2');return true},
  original:()=>{
   const home=join(process.env.FMP_HOME,'development-v1')
   file=join(home,readdirSync(home).find(x=>x.endsWith('.json')))
   raw=readFileSync(file)
   return JSON.parse(raw).tasks[0]
  },
  replace:task=>{
   const state=JSON.parse(raw)
   state.tasks[0]=task
   writeFileSync(file,JSON.stringify(state))
   return true
  },
  restore:()=>{writeFileSync(file,raw);return true}
 }
}
contracts(38,[
 "Team receipts recheck task evidence through Blood after closure",
 "Blood checks reject missing or contradictory task facts"
],fixture)
