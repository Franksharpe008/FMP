// Frank Sharpe · FMP · MIT
import {contracts} from './contracts.mjs'
import {worktree} from './worktree-fixture.mjs'
import fs from 'node:fs'
import {join} from 'node:path'
import {sessionOperation,git,snapshot,workspace,compareInventory} from '../skills/fmp/scripts/dev-workspace.mjs'
import {currentBranch,assertBranch,cleanHead} from '../skills/fmp/scripts/coordination.mjs'
import {repositoryRoute} from '../skills/fmp/scripts/dev-session.mjs'
contracts(56,(t,i)=>{
 if(i>=4)return {compare:a=>compareInventory(...a),route:a=>repositoryRoute(...a)}
 const {cwd:r,git:command,write,save}=worktree(t)
 const fast=body=>sessionOperation(body,true)
 write('code','000');write('.gitignore','.cache/\nignored\n')
 save('initial')
 const base=command('rev-parse','HEAD')
 return {
  info:()=>({r,base}),plain:()=>snapshot(r),session:()=>fast(()=>snapshot(r)),
  files:()=>{
   write('ignored','text');write('extra','task')
   fs.mkdirSync(join(r,'sub'));write('sub/001.cjs','a');write('sub/X y','b')
   return null
  },
  add:()=>command('add','extra'),move:()=>command('mv','code','new'),
  remove:()=>fs.rmSync(join(r,'extra'))??null,link:()=>fs.symlinkSync('new',join(r,'link'))??null,
  code:v=>write('code',v)??null,mode:()=>fs.chmodSync(join(r,'code'),0o755)??null,
  workspace:nested=>fast(()=>workspace(nested?join(r,'nested'):r)),
  head:()=>fast(()=>cleanHead(r)),reset:()=>command('reset','--hard','-q',base),
  commit:()=>command('commit','--allow-empty','-qm','updated'),
  assert:state=>fast(()=>assertBranch(r,state))??null,branch:()=>fast(()=>currentBranch(r)),
  other:()=>command('checkout','-qb','other'),detach:()=>command('checkout','-q','--detach',base),
  nested:()=>fs.mkdirSync(join(r,'nested'))??null,orphan:()=>command('checkout','--orphan','separate'),
  root:()=>command('commit','-qm','new root'),ancestor:()=>fast(()=>git(r,'merge-base','--is-ancestor',base,'HEAD')),
  cancel:()=>fast(()=>{throw Error('cancelled')})
 }
})
