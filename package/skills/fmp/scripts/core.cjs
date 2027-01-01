// First Motion Protocol · Frank Sharpe · MIT
const bytes=require('node:fs').readFileSync(require.resolve('./engine.wasm'))
const core=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports
core.__wasm_call_ctors?.()
module.exports=core
