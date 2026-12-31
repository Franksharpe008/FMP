// Frank Sharpe · FMP · MIT
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {sessionOperation,git,snapshot,workspace} from '../skills/fmp/scripts/dev-workspace.mjs'
import {currentBranch,assertBranch,cleanHead} from '../skills/fmp/scripts/coordination.mjs'
function repo(t){
 const home=fs.mkdtempSync(join(tmpdir(),'fmp-git-check-'))
 const r=fs.realpathSync(home)
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
 const command=(...args)=>execFileSync('git',['-c','user.name=Tester','-c','user.email=fixture@example.invalid','-c','core.hooksPath=/dev/null','-c','commit.gpgsign=false',...args],{cwd:r,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
 const write=(name,value)=>fs.writeFileSync(join(r,name),value)
 command('init','-qb','work')
 write('code','000');write('.gitignore','.cache/\nignored\n')
 command('add','-A');command('commit','-qm','initial')
 return {r,command,write,base:command('rev-parse','HEAD')}
}
const fast=body=>sessionOperation(body,true)
test('Session and ordinary snapshots match on tracked, ignored, untracked, staged and removed paths',t=>{
 const {r,command,write}=repo(t)
 const compare=()=>assert.deepEqual(fast(()=>snapshot(r)),snapshot(r))
 compare();write('ignored','text');write('extra','task')
 fs.mkdirSync(join(r,'sub'));write('sub/001.cjs','a');write('sub/X y','b')
 compare();command('add','extra');command('mv','code','new');compare()
 fs.rmSync(join(r,'extra'));compare()
 fs.symlinkSync('new',join(r,'link'))
 assert.throws(()=>fast(()=>snapshot(r)))
 assert.throws(()=>snapshot(r))
})
test('Session reads fresh evidence after changes to file contents, mode and branch',t=>{
 const {r,write,base,command}=repo(t)
 const state={team:{branch:'work',base}}
 assert.equal(fast(()=>workspace(r)),r)
 const first=fast(()=>snapshot(r));write('code','999')
 const second=fast(()=>snapshot(r));assert.notEqual(first.code,second.code)
 fs.chmodSync(join(r,'code'),0o755);assert.notEqual(fast(()=>snapshot(r)).code,second.code)
 assert.throws(()=>fast(()=>cleanHead(r)))
 command('reset','--hard','-q',base)
 command('commit','--allow-empty','-qm','updated')
 fast(()=>assertBranch(r,state));assert.notEqual(fast(()=>cleanHead(r)),base)
 command('checkout','-qb','other')
 assert.throws(()=>fast(()=>assertBranch(r,state)))
 command('checkout','-q','--detach',base)
 assert.throws(()=>fast(()=>currentBranch(r)))
})
test('Foreign history fails the ancestor check and nested paths cannot stand in for the root',t=>{
 const {r,command,base}=repo(t)
 fs.mkdirSync(join(r,'nested'))
 assert.throws(()=>fast(()=>workspace(join(r,'nested'))))
 command('checkout','--orphan','separate')
 command('commit','-qm','new root')
 assert.throws(()=>fast(()=>git(r,'merge-base','--is-ancestor',base,'HEAD')))
 assert.equal(fast(()=>currentBranch(r)),'separate')
})
test('Session failure cannot replace the ordinary Git path or discard later modifications',t=>{
 const {r,write}=repo(t)
 const a=snapshot(r)
 assert.throws(()=>fast(()=>{throw Error('cancelled')}),/cancelled/)
 write('code','ABC')
 assert.notEqual(snapshot(r).code,a.code)
 assert.deepEqual(snapshot(r),fast(()=>snapshot(r)))
})
import {compareInventory} from '../skills/fmp/scripts/dev-workspace.mjs'
import {repositoryRoute} from '../skills/fmp/scripts/dev-session.mjs'
test('Wrong or missing paths never pass the inventory check',()=>{
 assert.equal(compareInventory(['a','B'],['B','a']),true)
 for(const bad of [['a'],['a','b'],['a','B','extra'],['a','a']])assert.equal(compareInventory(bad,['a','B']),false)
})
test('Every critical transition uses Git. Unknown operations stop.',()=>{
 for(const k of ['design','approve','branch-packet','branch-review','handoff','verify-handoff','finish','status','history'])assert.equal(repositoryRoute(k),'git')
 for(const k of ['baseline','verify','unknown'])assert.equal(repositoryRoute('run',k),'git')
 assert.equal(repositoryRoute('run','confirm'),'compare')
 assert.equal(repositoryRoute('review'),'compare')
 assert.equal(repositoryRoute('unsupported'),'hold')
})
