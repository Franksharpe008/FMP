// First Motion Protocol · Frank Sharpe · MIT
import test from 'node:test'
import {contracts} from './contracts.mjs'
import {open,groupSession} from './group-session.mjs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import fs from 'node:fs'
const node=process.execPath
const names=['price','shipping']
for(const cause of ['replacement','mode','symlink']){
 test('Session review checks current '+cause+' even immediately after green',async t=>{
  const {action,jobs,write,cwd,send}=await open(t,'fast')
  await action(['group','red'],{jobs})
  for(const k of names)write(k+'.cjs','module.exports=1')
  await action(['group','green'],{jobs:jobs.map(({id,argv})=>({id,argv}))})
  const board=(await send(['board'])).result
  const request={revision:7,stage:'spec',by:'judge',note:'Checked',token:board.active.find(t=>t.id==='price').token,id:'price',pass:true}
  const path=join(cwd,'price.cjs'),m=fs.statSync(path).mode
  if(cause==='replacement'){
   write('new.cjs','module.exports=2')
   fs.renameSync(join(cwd,'new.cjs'),path)
  }else if(cause==='mode')fs.chmodSync(path,0o755)
  else {fs.unlinkSync(path);fs.symlinkSync('shipping.cjs',path)}
  assert.equal((await send(['review'],request)).state,'rejected')
  assert.equal((await send(['board'])).result.revision,7)
  fs.unlinkSync(path);write('price.cjs','module.exports=1');fs.chmodSync(path,m)
  await action(['review'],request)
 })
}
contracts(19,[
 "Pipelined checks reject new file during a live group",
 "Pipelined checks reject same-revision approval during a live group",
 "Pipelined checks reject replaced file during a live group",
 "Pipelined checks reject stop during a live group"
],groupSession('fast'))
test('A group can hand off to a single approved check without reusing a process',async t=>{
 const {action,write,jobs,send}=await open(t,'fast')
 await action(['group','red'],{jobs})
 for(const {id,argv} of jobs){
  write(id+'.cjs','module.exports=1')
  const r=await action(['run','green',id,'--',...argv])
  assert.equal(r.check.exit,0)
 }
 assert.deepEqual((await send(['board'])).result.active.map(x=>x.state),['spec','spec'])
})
