// Frank Sharpe · FMP · MIT
import {contracts} from './contracts.mjs'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {sessionOperation,git,snapshot,workspace,compareInventory} from '../skills/fmp/scripts/dev-workspace.mjs'
import {currentBranch,assertBranch,cleanHead} from '../skills/fmp/scripts/coordination.mjs'
import {repositoryRoute} from '../skills/fmp/scripts/dev-session.mjs'
contracts(56,[
 "Session and ordinary snapshots match on tracked, ignored, untracked, staged and removed paths",
 "Session reads fresh evidence after changes to file contents, mode and branch",
 "Foreign history fails the ancestor check and nested paths cannot stand in for the root",
 "Session failure cannot replace the ordinary Git path or discard later modifications",
 "Wrong or missing paths never pass the inventory check",
 "Every critical transition uses Git. Unknown operations stop."
],(t,i)=>{
 if(i>=4)return {compare:a=>compareInventory(...a),route:a=>repositoryRoute(...a)}
 const home=fs.mkdtempSync(join(tmpdir(),'fmp-git-check-'))
 const r=fs.realpathSync(home)
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
 const command=(...args)=>execFileSync('git',['-c','user.name=Tester','-c','user.email=fixture@example.invalid','-c','core.hooksPath=/dev/null','-c','commit.gpgsign=false',...args],{cwd:r,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
 const write=(name,value)=>fs.writeFileSync(join(r,name),value)
 const fast=body=>sessionOperation(body,true)
 command('init','-qb','work')
 write('code','000');write('.gitignore','.cache/\nignored\n')
 command('add','-A');command('commit','-qm','initial')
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
