// First Motion Protocol · Frank Sharpe · MIT
import test from 'node:test'
import {contracts} from './contracts.mjs'
import {open,groupSession} from './group-session.mjs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import fs from 'node:fs'
const node=process.execPath
const names=['price','shipping']
contracts(18,[
 "Streamed check refuses a concurrent permission change",
 "Streamed check refuses a concurrent replacement change",
 "Streamed check refuses a concurrent head change",
 "Streamed check refuses a concurrent same-revision approval change",
 "Streamed check refuses a concurrent symlink change"
],groupSession('stream'))
test('Retried task requires a real fix and a separately released authorized test',async t=>{
 const {jobs,action,send,write}=await open(t,'stream')
 await action(['group','red'],{jobs})
 for(const k of names)write(k+'.cjs','module.exports=1')
 await action(['group','green'],{jobs:jobs.map(({id,argv})=>({id,argv}))})
 const board=(await send(['board'])).result
 await action(['review'],{id:'price',stage:'spec',token:board.active.find(k=>k.id==='price').token,by:'judge',note:'Additional check failed',pass:false})
 await action(['respond'],{id:'price',action:'accept',reason:'Restore expected behavior'})
 const run=['run','green','price','--']
 assert.equal((await send([...run,node,'other.cjs'],{revision:9})).state,'rejected')
 write('price.cjs','module.exports=1;')
 const result=await action([...run,...jobs[0].argv])
 assert.equal(result.check.exit,0)
 assert.equal(result.check.launcher,'single-use')
 assert.equal((await send(['board'])).result.active.find(k=>k.id==='shipping').state,'spec')
})
test('Streamed worktree contents agree with Git and the ordinary reader',async t=>{
 const {cwd,write}=await open(t,'stream')
 const {sessionOperation,snapshot}=await import('../skills/fmp/scripts/dev-workspace.mjs')
 const old={...process.env}
 t.after(()=>{process.env=old})
 Object.assign(process.env,{FMP_FAST_GROUPS:'1',FMP_OVERLAP_CHECKS:'1',FMP_STREAM_CHECKS:'1'})
 const compare=()=>assert.deepEqual(sessionOperation(()=>snapshot(cwd),true),snapshot(cwd))
 compare()
 write('keep-52','v'.repeat(1024))
 fs.chmodSync(join(cwd,'keep-0'),0o755)
 compare()
 fs.renameSync(join(cwd,'keep-47'),join(cwd,'another'))
 compare()
 write('another','x'.repeat(65537))
 compare()
 fs.symlinkSync('keep-1',join(cwd,'link'))
 assert.throws(()=>sessionOperation(()=>snapshot(cwd),true))
 assert.throws(()=>snapshot(cwd))
})
