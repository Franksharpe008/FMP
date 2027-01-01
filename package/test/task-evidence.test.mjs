import {contracts} from './contracts.mjs'
import {taskEvidence} from '../skills/fmp/scripts/engine.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {journal} from './worktree-fixture.mjs'
import {teamProject} from './team-fixture.mjs'

function fixture(t,i){
 if(i===1)return {taskEvidence}
 const {shared}=teamProject(t)
 let file,raw
 return {
  ...shared,
  original:()=>{
   file=journal(process.env.FMP_HOME)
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
contracts(38,fixture)
