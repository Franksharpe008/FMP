// First Motion Protocol · Frank Sharpe · MIT
import test from 'node:test'
import {contracts} from './contracts.mjs'
import {groupSession} from './group-session.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
contracts(20,[
 "Overlapped baseline · none",
 "Overlapped baseline · file",
 "Overlapped baseline · stop",
 "Overlapped baseline · approval",
 "Overlapped baseline · branch",
 "Overlapped baseline · head"
],groupSession('baseline'))
import {snapshot,sessionOperation,load,commit} from '../skills/fmp/scripts/dev-workspace.mjs'
import {assertBranch} from '../skills/fmp/scripts/coordination.mjs'
function temp(t){
 const root=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'fmp-reader-')))
 const old=process.env.FMP_OVERLAP_CHECKS
 process.env.FMP_OVERLAP_CHECKS='1'
 t.after(()=>{if(old===undefined)delete process.env.FMP_OVERLAP_CHECKS;else process.env.FMP_OVERLAP_CHECKS=old;fs.rmSync(root,{recursive:true,force:true})})
 return root
}
test('Journal refuses replacement at unchanged revision and leaves no lock',t=>{
 const root=temp(t),file=join(root,'state')
 commit(file,0,{schema:1,revision:0,tasks:[]})
 const value=load(file)
 fs.appendFileSync(file,' ')
 assert.throws(()=>commit(file,1,value),/Stale/)
 assert.equal(load(file).revision,1)
 assert.equal(fs.existsSync(file+'.lock'),false)
})
test('Fast and standard file lists agree across byte and mode changes and fallbacks',t=>{
 const root=temp(t)
 const git=(...args)=>execFileSync('git',args,{cwd:root,env:{...process.env,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},encoding:'utf8'}).trim()
 git('init','-qb','dev-tests')
 const f=join(root,'rule.cjs')
 fs.writeFileSync(f,Buffer.from([0,1,255]))
 fs.writeFileSync(join(root,'empty'),'')
 fs.writeFileSync(join(root,'naïve'),'value')
 git('add','.')
 git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','-qm','base')
 const read=()=>sessionOperation(()=>snapshot(root),true)
 const check=()=>{const expected=snapshot(root);assert.deepEqual(read(),expected);return expected}
 const start=check()
 fs.writeFileSync(f,Buffer.from([0,1,254]))
 const changed=check()
 assert.notDeepEqual(changed,start)
 fs.chmodSync(f,0o755)
 assert.notDeepEqual(check(),changed)
 fs.writeFileSync(f,Buffer.alloc(70000))
 check()
 fs.mkdirSync(join(root,'more'))
 fs.writeFileSync(join(root,'more','file'),'nested')
 check()
 fs.symlinkSync('rule.cjs',join(root,'alias'))
 assert.throws(read,/regular files|disagree/)
})
test('Fresh lineage observes a branch change at the same commit',t=>{
 const root=temp(t)
 const git=(...args)=>execFileSync('git',args,{cwd:root,env:{...process.env,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},encoding:'utf8'}).trim()
 git('init','-qb','first')
 git('-c','user.name=QA','-c','user.email=test@example.invalid','commit','--allow-empty','-qm','base')
 const s={team:{branch:'first',base:git('rev-parse','HEAD')}}
 const verify=()=>sessionOperation(()=>assertBranch(root,s),true)
 verify()
 git('switch','-qc','other')
 assert.throws(verify,/branch changed/i)
})
