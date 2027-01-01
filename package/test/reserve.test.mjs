import {contracts} from './contracts.mjs'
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
 function reserve(name){
  const slot=reserveOne(root,name?[cmd[0],name]:cmd)
  if(slot)t.after(()=>slot.close())
  return slot
 }
 let slot=reserve()
 const write=body=>()=>{writeFileSync(source,body);return true}
 return {
  wait:ms=>wait(ms,true),exists:()=>existsSync(mark),read:()=>readFileSync(mark,'utf8'),
  close:()=>slot.close().then(()=>true),
  run:name=>{
   try{return slot.run(root,name?[cmd[0],name]:cmd)}
   catch(e){return {synchronousError:e.message}}
  },
  probe:reserve,fresh:()=>!!(slot=reserve()),
  options:()=>{
   process.env.NODE_OPTIONS='--trace-warnings'
   try{return reserve()}finally{delete process.env.NODE_OPTIONS}
  },
  replace:write("require('node:assert/strict').equal(require.main,module);require('node:fs').writeFileSync('ran','new')"),
  seed:write("global.x=7;console.log(process.pid);process.exitCode=1"),
  inspect:write("require('node:assert/strict').equal(global.x,undefined);console.log(process.pid)")
 }
}
contracts(40,[
 "The reserved process reads the final script only on release and is single use",
 "Unused slots close without executing the script",
 "No other command may claim a waiting process",
 "Consecutive reserved processes have separate globals, modules and exit evidence"
],prepare)
