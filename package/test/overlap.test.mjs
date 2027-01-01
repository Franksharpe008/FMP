// First Motion Protocol · Frank Sharpe · MIT
import {isolated} from './contracts.mjs'
import {groupSession,readers} from './group-session.mjs'
import {join} from 'node:path'
import {worktree,samples} from './worktree-fixture.mjs'
import fs from 'node:fs'
isolated(20,groupSession)
import {sessionOperation,load,commit} from '../skills/fmp/scripts/dev-workspace.mjs'
import {assertBranch} from '../skills/fmp/scripts/coordination.mjs'

isolated(60,({suite},i,t)=>{
 const {cwd:root,git,save}=worktree(t,[false,'dev-tests','first'][i])
 const file=join(root,'state')
 let prior
 if(i===0)return {
  save:q=>{commit(file,0,q);prior=load(file);return true},
  append:()=>{fs.appendFileSync(file,' ');return true},
  retry:()=>{commit(file,1,prior);return true},
  read:()=>load(file),
  locked:()=>fs.existsSync(file+'.lock')
 }
 if(i===2){
  git('commit','--allow-empty','-qm','base')
  const s={team:{branch:'first',base:git('rev-parse','HEAD')}}
  return {
   verify:()=>{sessionOperation(()=>assertBranch(root,s),true);return true},
   switch:()=>git('switch','-qc','other')
  }
 }
 const change=samples(root,suite)
 change('initial')
 save('base')
 return {
  ...readers(root),
  bytes:()=>change('bytes'),mode:()=>change('mode'),large:()=>change('large'),
  nested:()=>change('nested'),link:()=>change('link')
 }
})
