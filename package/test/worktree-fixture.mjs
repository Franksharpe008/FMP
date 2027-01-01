// Frank Sharpe · MIT. The test host owns every Git command and fixture file.
// Only operations explicitly returned by each suite are available to Blood.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir,devNull} from 'node:os'
export {cli} from './contracts.mjs'
import {fixtureInput} from './contracts.mjs'
import {spawnSync} from 'node:child_process'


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

export function journal(home){
 const dir=join(home,'development-v1')
 return join(dir,fs.readdirSync(dir).find(n=>n.endsWith('.json')))
}

export function samples(root,suite){
 const scripts={'price.cjs':'module.exports=1','new.cjs':'module.exports=2','unexpected.cjs':'void 0'}
 const file=name=>{
  assert(/^(?:keep-\d+|another|new|link|alias|empty|naïve|more(?:\/file)?|code|\.gitignore|ignored|extra|sub(?:\/(?:001\.cjs|X y))?|nested|(?:price|new|unexpected|rule)\.cjs)$/.test(name))
  return join(root,name)
 }
 let mode
 return key=>{
  const rows=fixtureInput(suite,key)
  assert(rows.length)
  for(const {path,text,count,bytes,link,rename,directory,executable,remember,restore,remove} of rows){
   const dst=file(path)
   if(remove)fs.unlinkSync(dst)
   if(remember)mode=fs.statSync(dst).mode
   else if(directory)fs.mkdirSync(dst)
   else if(rename)fs.renameSync(dst,file(rename))
   else if(link){
    assert(['new','rule.cjs','keep-1','shipping.cjs'].includes(link))
    fs.symlinkSync(link,dst)
   }
   else if(executable)fs.chmodSync(dst,0o755)
   else {
    assert(count>0&&count<=70000)
    const body=bytes.length?Buffer.from(bytes):!text&&count>1?Buffer.alloc(count):text.repeat(count)
    fs.writeFileSync(dst,scripts[path]??body)
    if(restore)fs.chmodSync(dst,mode)
   }
  }
  return suite===56?null:true
 }
}
