// First Motion Protocol · Frank Sharpe · MIT
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
if(process.argv[2]==='--check'){
 const bytes=readFileSync(process.argv[3])
 const module=new WebAssembly.Module(bytes)
 if(WebAssembly.Module.imports(module).length)throw Error('The planner must run offline')
 for(const name of ['memory','advise','blood_alloc','blood_free']){
  if(!WebAssembly.Module.exports(module).some(e=>e.name===name))throw Error('Missing planner export '+name)
 }
}else{
 execFileSync(process.env.BLOOD||'blood',['run','motion.main','--','planner'],{cwd:new URL('../website/',import.meta.url),stdio:'inherit'})
}
