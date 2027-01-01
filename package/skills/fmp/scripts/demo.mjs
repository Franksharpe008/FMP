import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {domains,fixture} from './cases.mjs'
import {memoryPolicy as check} from './memory-port.mjs'
const root=mkdtempSync(join(tmpdir(),'fmp-run-'))
const cli=fileURLToPath(new URL('./fmp.mjs',import.meta.url))
const run=(args,input='')=>{
  const r=spawnSync(process.execPath,[cli,...args],{cwd:root,input,encoding:'utf8',
    env:{...process.env,FMP_HOME:join(root,'store'),FMP_PROFILE:'default'}})
  if(r.status!==0)throw Error(r.stderr)
  return JSON.parse(r.stdout)
}
try {
  const {header,regression,unrelated}=check(710,fixture('business'))
  console.log(header)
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
    const lines=check(711,{name,title:name.toUpperCase(),prior:!!before.match,selected:next.match??null,
      context:hook.hookSpecificOutput.additionalContext,lesson:d.lesson,evidence:proposal.evidence,
      fresh,expected,corrected:d.after(fresh),original:d.before(fresh)})
    for(const line of lines)console.log(line)
  }
  writeFileSync(join(root,'bad.json'),JSON.stringify(regression))
  const {eligible,decision}=run(['review','bad.json'])
  console.log(check(712,{eligible:!!eligible,decision:decision??null}))
  console.log(check(713,!!run(['start'],unrelated).match))
}finally { rmSync(root,{recursive:true,force:true}) }
