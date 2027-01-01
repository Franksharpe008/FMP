// First Motion Protocol · Frank Sharpe · MIT
// Publish the agent's compiled planner and its minimal browser binding.
// Keep the existing direct-file page usable when a browser blocks file fetches.
import {readFileSync,writeFileSync} from 'node:fs'
const source=new URL('../package/skills/fmp/scripts/advisor.wasm',import.meta.url)
const target=new URL('../docs/assets/',import.meta.url)
const bytes=readFileSync(source)
const module=new WebAssembly.Module(bytes)
if(WebAssembly.Module.imports(module).length)throw Error('The planner must run offline')
for(const name of ['memory','advise','blood_alloc','blood_free']){
 if(!WebAssembly.Module.exports(module).some(e=>e.name===name))throw Error('Missing planner export '+name)
}
writeFileSync(new URL('planner.wasm',target),bytes)
