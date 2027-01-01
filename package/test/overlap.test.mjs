// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {groupSession} from './group-session.mjs'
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

contracts(60,[
 'Journal refuses replacement at unchanged revision and leaves no lock',
 'Fast and standard file lists agree across byte and mode changes and fallbacks',
 'Fresh lineage observes a branch change at the same commit'
],(t,i)=>{
 const root=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'fmp-reader-')))
 const old=process.env.FMP_OVERLAP_CHECKS
 process.env.FMP_OVERLAP_CHECKS='1'
 t.after(()=>{if(old===undefined)delete process.env.FMP_OVERLAP_CHECKS;else process.env.FMP_OVERLAP_CHECKS=old;fs.rmSync(root,{recursive:true,force:true})})
 const file=join(root,'state')
 let prior
 if(i===0)return {
  save:q=>{commit(file,0,q);prior=load(file);return true},
  append:()=>{fs.appendFileSync(file,' ');return true},
  retry:()=>{commit(file,1,prior);return true},
  read:()=>load(file),
  locked:()=>fs.existsSync(file+'.lock')
 }
 const git=(...args)=>execFileSync('git',args,{cwd:root,env:{...process.env,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'},encoding:'utf8'}).trim()
 const save=(...flags)=>git('-c','user.name=QA','-c','user.email=test@example.invalid','commit',...flags,'-qm','base')
 if(i===2){
  git('init','-qb','first');save('--allow-empty')
  const s={team:{branch:'first',base:git('rev-parse','HEAD')}}
  return {
   verify:()=>{sessionOperation(()=>assertBranch(root,s),true);return true},
   switch:()=>git('switch','-qc','other')
  }
 }
 git('init','-qb','dev-tests')
 const f=join(root,'rule.cjs')
 fs.writeFileSync(f,Buffer.from([0,1,255]))
 fs.writeFileSync(join(root,'empty'),'')
 fs.writeFileSync(join(root,'naïve'),'value')
 git('add','.');save()
 return {
  fast:()=>sessionOperation(()=>snapshot(root),true),
  plain:()=>snapshot(root),
  bytes:()=>{fs.writeFileSync(f,Buffer.from([0,1,254]));return true},
  mode:()=>{fs.chmodSync(f,0o755);return true},
  large:()=>{fs.writeFileSync(f,Buffer.alloc(70000));return true},
  nested:()=>{fs.mkdirSync(join(root,'more'));fs.writeFileSync(join(root,'more','file'),'nested');return true},
  link:()=>{fs.symlinkSync('rule.cjs',join(root,'alias'));return true}
 }
})
