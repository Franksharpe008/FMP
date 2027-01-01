// First Move Protocol · Frank Sharpe · MIT
// A self-contained local test of the installed CLI. Never reads existing history.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {restartFlags} from './engine.mjs'
import {reconcile} from './reconcile.mjs'

import {memoryPolicy as check} from './memory-port.mjs'
export function checkup(){
  const cli=fileURLToPath(new URL('./fmp.mjs',import.meta.url))
  const temp=mkdtempSync(join(tmpdir(),'fmp-checkup-'))
  try{
    const env={...process.env,FMP_PERSON:'test',FMP_PROJECT:'delivery',FMP_HOME:join(temp,'private'),FMP_PROFILE:'test'}
    const {files,runs,expected,broken,corrected}=check(503,null)
    const results=files.map(({names,project})=>JSON.parse(execFileSync(process.execPath,[cli,'files'],{
      cwd:temp,env:{...env,FMP_PROJECT:project},timeout:10000,encoding:'utf8',input:JSON.stringify(names)
    })))
    const flags=restartFlags(runs)
    const {findings}=reconcile({expected,returned:broken})
    const {state}=reconcile({expected,returned:corrected})
    return check(503,{files:results,flags,findings,state})
  }finally{rmSync(temp,{recursive:true,force:true})}
}
