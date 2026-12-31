import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {domains,fixture} from './cases.mjs'
const root=mkdtempSync(join(tmpdir(),'fmp-run-'))
const cli=fileURLToPath(new URL('./fmp.mjs',import.meta.url))
const run=(args,input='')=>{
  const r=spawnSync(process.execPath,[cli,...args],{cwd:root,input,encoding:'utf8',
    env:{...process.env,FMP_HOME:join(root,'store'),FMP_PROFILE:'default'}})
  if(r.status!==0)throw Error(r.stderr)
  return JSON.parse(r.stdout)
}
try {
  console.log('FMP · First Motion Protocol  /  Frank Sharpe\nSynthetic replays in a disposable project. No model calls.\n')
  mkdirSync(join(root,'.git'))
  for (const [name,d] of Object.entries(domains)) {
    const trial=fixture(name), file=join(root,name+'.json')
    const [fresh,expected]=d.inputs[3], prompt=d.ask+' '+JSON.stringify(fresh)
    const before=run(['start'],prompt)
    writeFileSync(file,JSON.stringify(trial))
    const proposal=run(['review',file])
    if(!proposal.eligible)throw Error(proposal.decision)
    run(['adopt',file,proposal.approval])
    const next=run(['start'],prompt)
    const hook=run(['hook'],JSON.stringify({hook_event_name:'UserPromptSubmit',prompt,cwd:root}))
    if(before.match||next.match!==name||!hook.hookSpecificOutput.additionalContext.includes(d.lesson))
      throw Error('Unexpected selection')
    const result=d.after(fresh)
    if(result!==expected||d.before(fresh)===result)throw Error('Fresh check failed')
    console.log(name.toUpperCase()+'   '+proposal.evidence.before+'/3 → '+proposal.evidence.after+'/3   |   Fresh input '+JSON.stringify(fresh))
    console.log('First move   '+d.lesson+'\nOriginal '+d.before(fresh)+'   Corrected '+result+'   Expected '+expected+'\n')
  }
  const bad=fixture('business')
  bad.cases[1].runs[0].after=0
  writeFileSync(join(root,'bad.json'),JSON.stringify(bad))
  const reject=run(['review','bad.json'])
  if (reject.eligible || reject.decision!=='regression')throw Error('Regression missed')
  console.log('A change that fixes one case and breaks another was rejected.')
  if(run(['start'],'Draft a thank-you note').match)throw Error('Unrelated check selected')
  console.log('No lesson was selected for an unrelated request.')
}finally { rmSync(root,{recursive:true,force:true}) }
