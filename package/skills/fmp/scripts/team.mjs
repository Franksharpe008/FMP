// First Move Protocol • Frank Sharpe • MIT
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {advise} from './advisor.mjs'
import {need} from './dev-workspace.mjs'
const home=fileURLToPath(new URL('../',import.meta.url))
export async function team(args){
 need(args.length===2&&args[0]==='export'&&path.isAbsolute(args[1]),'Use fmp team export with an absolute, new folder')
 const dest=path.resolve(args[1]),parent=fs.realpathSync(path.dirname(dest)),root=path.join(parent,path.basename(dest))
 need(root!==home.slice(0,-1)&&!root.startsWith(home),'Keep exports outside the installed skill')
 fs.mkdirSync(root,{mode:0o700})
 const put=(name,data,mode=0o600)=>{
  const file=path.join(root,name)
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700})
  fs.writeFileSync(file,typeof data==='string'?data:JSON.stringify(data,null,2)+'\n',{mode,flag:'wx'})
 }
 const guide=fs.readFileSync(path.join(home,'references/team.md'),'utf8')
 const doc=fs.readFileSync(path.join(home,'references/readiness.md'),'utf8')
 const bundle=advise(120,doc,Buffer.byteLength(doc)*6+2048)
 const {info,header,readiness,scope,capabilities}=bundle
 put('package.json',bundle.package)
 put('skills/fmp-team/SKILL.md',header+guide)
 put('index.js',"export {default, FmpTeamPlugin} from './resources/fmp/scripts/team-host.mjs'\n")
 put('session.mjs',"import {sessionStart} from './resources/fmp/scripts/team-host.mjs'\nprocess.stdout.write(JSON.stringify(sessionStart()))\n")
 put('.claude-plugin/plugin.json',info)
 put('.codex-plugin/plugin.json',{...info,skills:'./skills/',hooks:{}})
 put('hooks/hooks.json',{hooks:{SessionStart:[{matcher:'startup|resume|clear|compact',hooks:[{type:'command',command:'node "${CLAUDE_PLUGIN_ROOT}/session.mjs"'}]}]}})
 put('README.md',guide)
 put('readiness.md',readiness)
 put('skills/fmp-team/readiness.md',readiness)
 const target=path.join(root,'resources/fmp')
 fs.cpSync(home,target,{recursive:true,force:false,errorOnExist:true,filter:src=>{
  const s=fs.lstatSync(src);need(!s.isSymbolicLink()&&(s.isFile()||s.isDirectory()),'Only regular skill files can be exported')
  const sub=path.relative(home,src)
  if(sub==='scripts/repository.node')return false
  return !sub||bundle.include.includes(sub.split(path.sep)[0])
 }})
 return {created:root,activated:false,scope,cli:path.join(target,'scripts/fmp.mjs'),capabilities}
}
