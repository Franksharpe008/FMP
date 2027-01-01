// Frank Sharpe · FMP · MIT
import {contracts} from './contracts.mjs'
import {worktree,samples} from './worktree-fixture.mjs'
import fs from 'node:fs'
import {join} from 'node:path'
import {sessionOperation,git,snapshot,workspace,compareInventory} from '../skills/fmp/scripts/dev-workspace.mjs'
import {currentBranch,assertBranch,cleanHead} from '../skills/fmp/scripts/coordination.mjs'
import {repositoryRoute} from '../skills/fmp/scripts/dev-session.mjs'
contracts(56,(t,i)=>{
 if(i>=4)return {compare:a=>compareInventory(...a),route:a=>repositoryRoute(...a)}
 const {cwd:r,git:command,write,save}=worktree(t)
 const fast=body=>sessionOperation(body,true)
 const change=samples(r,56)
 change('initial')
 save('initial')
 const base=command('rev-parse','HEAD')
 return {
  info:()=>({r,base}),plain:()=>snapshot(r),session:()=>fast(()=>snapshot(r)),
  files:()=>change('files'),
  add:()=>command('add','extra'),move:()=>command('mv','code','new'),
  remove:()=>fs.rmSync(join(r,'extra'))??null,link:()=>change('link'),
  code:v=>write('code',v)??null,mode:()=>change('mode'),
  workspace:nested=>fast(()=>workspace(nested?join(r,'nested'):r)),
  head:()=>fast(()=>cleanHead(r)),reset:()=>command('reset','--hard','-q',base),
  commit:()=>command('commit','--allow-empty','-qm','updated'),
  assert:state=>fast(()=>assertBranch(r,state))??null,branch:()=>fast(()=>currentBranch(r)),
  other:()=>command('checkout','-qb','other'),detach:()=>command('checkout','-q','--detach',base),
  nested:()=>change('nested'),orphan:()=>command('checkout','--orphan','separate'),
  root:()=>command('commit','-qm','new root'),ancestor:()=>fast(()=>git(r,'merge-base','--is-ancestor',base,'HEAD')),
  cancel:()=>fast(()=>{throw Error('cancelled')})
 }
})
