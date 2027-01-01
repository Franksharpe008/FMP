// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {runCLI} from './contracts.mjs'
import {readFileSync,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inspire,originality,creativeContext} from '../skills/fmp/scripts/creative.mjs'
import {creativeReview} from '../skills/fmp/scripts/engine.mjs'
const example=fileURLToPath(new URL('../examples/originality.json',import.meta.url))
contracts(9,[
 "creative exploration is seeded, variable and domain-aware",
 "leave maintenance, fixed style and unrelated work alone",
 "a surface change is flagged and fresh concepts stay separate",
 "a repeated excerpt and a duplicated alternative both surface",
 "required structure is preserved and unknowns never become proof",
 "CLI and prompt hook add guidance without saving creative briefs"
],t=>{
 let cwd
 const cli=(args,input)=>runCLI(args,input,{cwd,env:{...process.env,FMP_HOME:join(cwd,'memory')}})
 return {
  inspire:a=>inspire(...a),originality,creativeContext,creativeReview:a=>creativeReview(...a),
  fixture:()=>JSON.parse(readFileSync(example)),
  workspace:()=>{
   cwd=mkdtempSync(join(tmpdir(),'fmp-creative-'))
   t.after(()=>rmSync(cwd,{recursive:true,force:true}))
   return cwd
  },
  files:()=>readdirSync(cwd),variation:x=>cli(['inspire','1'],x),start:x=>cli(['start'],x),
  hook:x=>cli(['hook'],x),example:x=>cli(['originality',example],x)
 }
})
