import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd = fileURLToPath(new URL('.',import.meta.url))
for (const args of [['check'], ['test'], ['build','firstmove.verdict','--emit','cdylib',
  '--target','wasm32-unknown-unknown','--dev','--opt','3','--lto','off','-o','../skills/fmp/scripts/engine.wasm']])
  execFileSync(process.env.BLOOD || 'blood',args,{cwd,stdio:'inherit'})
