import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync,readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {setTimeout as wait} from 'node:timers/promises'
import {reserveOne} from '../skills/fmp/scripts/dev-reserve.mjs'
function prepare(t){
 const root=mkdtempSync(join(tmpdir(),'fmp-ready-'))
 const opts=process.env.NODE_OPTIONS,paths=process.env.NODE_PATH
 delete process.env.NODE_OPTIONS;delete process.env.NODE_PATH
 t.after(()=>{if(opts!==undefined)process.env.NODE_OPTIONS=opts;if(paths!==undefined)process.env.NODE_PATH=paths;rmSync(root,{recursive:true,force:true})})
 const cmd=[process.execPath,'test.cjs']
 const source=join(root,'test.cjs'),mark=join(root,'ran')
 writeFileSync(source,"require('node:fs').writeFileSync('ran','old')")
 const slot=reserveOne(root,cmd)
 t.after(()=>slot.close())
 return {root,cmd,source,slot,mark}
}
test('The reserved process reads the final script only on release and is single use',async t=>{
 const {root,cmd,source,slot,mark}=prepare(t)
 await wait(130)
 assert.equal(existsSync(mark),false)
 writeFileSync(source,"require('node:assert/strict').equal(require.main,module);require('node:fs').writeFileSync('ran','new')")
 assert.equal((await slot.run(root,cmd)).exit,0)
 assert.equal(readFileSync(mark,'utf8'),'new')
 await assert.rejects(slot.run(root,cmd))
})
test('Unused slots close without executing the script',async t=>{
 const {root,slot,cmd,mark}=prepare(t)
 await wait(130)
 await slot.close()
 await assert.rejects(slot.run(root,cmd))
 assert.equal(existsSync(mark),false)
})
test('No other command may claim a waiting process',async t=>{
 const {slot,root,cmd,mark}=prepare(t)
 await assert.rejects(slot.run(root,[cmd[0],'other.cjs']))
 assert.equal(existsSync(mark),false)
 for(const x of ['--help','../outside.cjs','bad.js','/abs.cjs'])assert.equal(reserveOne(root,[cmd[0],x]),null)
 process.env.NODE_OPTIONS='--trace-warnings'
 assert.equal(reserveOne(root,cmd),null)
 delete process.env.NODE_OPTIONS
})
test('Consecutive reserved processes have separate globals, modules and exit evidence',async t=>{
 const {root,cmd,source,slot}=prepare(t)
 writeFileSync(source,"global.x=7;console.log(process.pid);process.exitCode=1")
 const first=await slot.run(root,cmd)
 assert.equal(first.exit,1)
 const second=reserveOne(root,cmd)
 t.after(()=>second.close())
 writeFileSync(source,"require('node:assert/strict').equal(global.x,undefined);console.log(process.pid)")
 const result=await second.run(root,cmd)
 assert.equal(result.exit,0)
 assert.notEqual(result.log,first.log)
})
