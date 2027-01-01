// Frank Sharpe · MIT. The test host owns every Git command and fixture file.
// Only operations explicitly returned by each suite are available to Blood.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir,devNull} from 'node:os'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

export const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))

export function worktree(t,branch='work',clean=false){
 const base=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'fmp-test-')))
 const cwd=join(base,'repo'),after=[]
 t.after(()=>{try{for(const close of after)close()}finally{fs.rmSync(base,{recursive:true,force:true})}})
 fs.mkdirSync(cwd)
 const env=clean?{PATH:process.env.PATH,HOME:base}:{...process.env}
 Object.assign(env,{FMP_HOME:join(base,'home'),GIT_CONFIG_GLOBAL:devNull,GIT_CONFIG_NOSYSTEM:'1'})
 const opts={cwd,env,encoding:'utf8'}
 const config=['-c','user.name=Test','-c','user.email=test@example.invalid','-c','core.hooksPath='+devNull,'-c','commit.gpgsign=false']
 function git(...args){
  const p=spawnSync('git',[...config,...args],opts)
  if(p.error)throw p.error
  assert.equal(p.status,0,p.stderr)
  return p.stdout.trim()
 }
 const write=(file,data)=>fs.writeFileSync(join(cwd,file),data)
 const save=message=>{git('add','-A');return git('commit','-qm',message)}
 if(branch!==false)git('init',...branch?['-qb',branch]:['-q'])
 return {base,cwd,opts,after,git,write,save}
}
