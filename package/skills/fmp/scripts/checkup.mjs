// First Move Protocol · Frank Sharpe · MIT
// A self-contained local test of the installed CLI. Never reads existing history.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {restartFlags} from './engine.mjs'
import {reconcile} from './reconcile.mjs'

const need=ok=>{if(!ok)throw Error('Installation check failed. Review the package and runtime.')}
export function checkup(){
  const cli=fileURLToPath(new URL('./fmp.mjs',import.meta.url))
  const temp=mkdtempSync(join(tmpdir(),'fmp-checkup-'))
  try{
    const env={...process.env,FMP_PERSON:'test',FMP_PROJECT:'delivery',FMP_HOME:join(temp,'private'),FMP_PROFILE:'test'}
    const check=(names,project='delivery')=>JSON.parse(execFileSync(process.execPath,[cli,'files'],{
      cwd:temp,env:{...env,FMP_PROJECT:project},timeout:10000,encoding:'utf8',input:JSON.stringify(names)
    }))
    const trial=check(['North.CSV','South.csv','South.csv.tmp'])
    const follow=check(['West.CsV','East.csv.bak','South.CSV'])
    const other=check(['Other.csv'],'other-project')
    need(trial.attempts.join(',')==='literal,folded'&&trial.matches.join(',')==='North.CSV,South.csv')
    need(follow.attempts.join(',')==='folded'&&follow.matches.join(',')==='West.CsV,South.CSV')
    need(other.first==='literal'&&other.matches.join(',')==='Other.csv')
    const flags=restartFlags([['007','run2','007','run1'],['007','run2','007','run2']])
    need(flags[0]===true&&flags[1]===false)
    const a={id:'A',run:'2',value:'3'},b={id:'B',run:'2',value:'6'}
    const expected=[{...a,keep:false},{...b,keep:true}]
    const bad=reconcile({expected,returned:[a,a]})
    const good=reconcile({expected,returned:[a,b]})
    need(JSON.stringify(bad.findings)===JSON.stringify([['duplicate','A'],['missing','B']]))
    need(good.state==='clean')
    return {passed:true,scope:'Local synthetic checks in a temporary store',
      firstTask:{methods:trial.attempts,correctFiles:trial.matches},
      newProcess:{methods:follow.attempts,correctFiles:follow.matches},
      separateProject:{first:other.first},restart:'stale run detected',
      batch:'missing and duplicate detected, corrected batch clean',
      hostActivation:'untested',modelCalls:0}
  }finally{rmSync(temp,{recursive:true,force:true})}
}
