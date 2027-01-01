#!/usr/bin/env node
// FMP · Frank Sharpe · MIT · Local account only. No downloads or agent calls.
import fs from 'node:fs'
import {resolve,join,dirname,delimiter,relative,isAbsolute,sep} from 'node:path'
import {homedir} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {randomUUID,createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {isDeepStrictEqual as equal} from 'node:util'
process.umask(0o077)
const src=dirname(fileURLToPath(import.meta.url)),home=homedir(),win=process.platform==='win32'
const local=join(home,'.local'),base=join(local,'share/first-move-protocol'),current=join(base,'current')
const bin=join(local,'bin',win?'fmp.cmd':'fmp'),manifest=join(base,'installation.json')
const hp=p=>join(home,p),read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),pretty=o=>JSON.stringify(o,null,2)+'\n'
const stat=p=>fs.lstatSync(p,{throwIfNoEntry:false}),dir=p=>fs.mkdirSync(p,{recursive:true,mode:0o700})
const need=(yes,msg)=>{if(!yes)throw Error(msg)}
const mode=process.argv[2]||'install'
const hash=data=>createHash('sha256').update(data).digest('hex')
function tree(p,root=p,map={}){
  const s=stat(p)
  need(s&&!s.isSymbolicLink(),'Unexpected link or missing input at '+p)
  if(s.isDirectory())for(const f of fs.readdirSync(p).sort())tree(join(p,f),root,map)
  else {need(s.isFile(),'Unexpected file at '+p);map[relative(root,p).split(sep).join('/')]=hash(fs.readFileSync(p))}
  return map
}
function stamp(p){
  const s=stat(p)
  if(!s)return null
  if(s.isSymbolicLink())return 'link:'+fs.readlinkSync(p)
  if(s.isFile())return 'file:'+hash(fs.readFileSync(p))
  return 'tree:'+hash(JSON.stringify(tree(p)))
}
const backupRoot=join(base,'backups')
const hosts=[
  ['.codex','codex','AGENTS.md'],
  ['.claude','claude','CLAUDE.md'],
  ['.gemini','agy','AGENTS.md','.gemini/config'],
  ['.config/opencode','opencode','AGENTS.md'],
  ['.qwen','qwen','QWEN.md'],
  ['.hermes','hermes'],
  ['.lmstudio','lms'],
  ['.pi','pi','agent/AGENTS.md','.agents'],
  ['.copilot','copilot','copilot-instructions.md','.agents'],
  ['.kimi','kimi',null,'.agents']
].map(([folder,cmd,file,root=folder],slot)=>({slot,folder:hp(folder),cmd,
  note:file&&hp(folder+'/'+file),skill:hp(root+'/skills/fmp')}))
const mcp=hp('.lmstudio/mcp.json'),shared=join(base,'skill')
const agy=hp('.gemini/config/hooks.json'),oc=hp('.config/opencode/plugins/fmp-entry')
const submitTargets=[hp('.codex/hooks.json'),hp('.claude/settings.json')]
const safePaths=new Set([...submitTargets,agy,oc,mcp,current,bin,manifest,shared,...hosts.flatMap(h=>h.note?[h.skill,h.note]:[h.skill])])
function safe(p){
  need(safePaths.has(p)||dirname(p)===join(base,'releases')&&/^\d+\.\d+\.\d+[-a-z.0-9]*$/.test(p.slice(dirname(p).length+1)),'Unrecognized FMP location')
  for(let q=dirname(p);q!==home;q=dirname(q)){
    need(q!==dirname(q)&&!stat(q)?.isSymbolicLink(),'Check linked parent '+q+' before installing')
  }
}
function transaction(backup,entries,stage,verify){
  const restore=mode==='--rollback',undo=[]
  const move=(a,b)=>{dir(dirname(b));fs.renameSync(a,b)}
  const save=(a,b)=>{move(a,b);undo.push([b,a])}
  try{
    for(let n=0;n<entries.length;n++){
      const i=restore?entries.length-1-n:n,{path,before}=entries[i]
      const target=join(stage,String(i)),prior=join(backup,'previous',String(i))
      if(restore){
        save(path,target)
        if(before!==null)save(prior,path)
      }else{
        need(stamp(path)===before,'Changed during installation. Retry after checking '+path)
        if(before!==null)save(path,prior)
        save(target,path)
      }
    }
    verify?.()
  }catch(error){for(const [a,b] of undo.reverse())move(a,b);throw error}
}
function rollback(backup,entries){
  for(const [i,e] of entries.entries()){
    safe(e.path)
    need(stamp(e.path)===e.after,'Changed since install. Keeping '+e.path)
    need(stamp(join(backup,'previous',String(i)))===e.before,'Previous files changed at '+e.path)
  }
  transaction(backup,entries,join(backup,'retired-'+randomUUID()))
  console.log('FMP changes rolled back. Previous files restored. Refresh open clients.')
}
function available(cmd){
  return (process.env.PATH||'').split(delimiter).filter(isAbsolute).some(d=>
    (win?['.exe','.cmd','.bat','']:['']).some(ext=>fs.existsSync(join(d,cmd+ext))))
}
async function install(){
  need(Number(process.versions.node.split('.')[0])>=20,'Node.js 20 or newer is required.')
  need(['install','--plan','--rollback'].includes(mode)&&process.argv.length<=3,'Usage: node install.mjs [--plan or --rollback]')
  const ver=json(join(src,'package/package.json')).version
  need(/^\d+\.\d+\.\d+[-a-z.0-9]*$/.test(ver),'Invalid package version')
  const release=join(base,'releases',ver)
  safe(manifest)
  need(!stat(manifest)||stat(manifest).isFile(),'Unexpected installation record')
  const old=stat(manifest)?json(manifest):null
  if(mode==='--rollback'){
    const b=old?.undo
    need(b&&dirname(b)===backupRoot&&stat(b)?.isDirectory(),'No matching installation backup')
    return rollback(b,json(join(b,'changes.json')))
  }
  if(old){
    need(/^\d+\.\d+\.\d+[-a-z.0-9]*$/.test(old.version)&&stat(current)?.isSymbolicLink()&&
      fs.realpathSync(current)===fs.realpathSync(join(base,'releases',old.version)),'Check the existing FMP runtime first.')
    need(equal(tree(fs.realpathSync(current)),old.release),'The installed runtime has local changes. It was left alone.')
  }else need(!stat(current),'Another FMP runtime exists. It was left alone.')
  const detected=hosts.filter(h=>fs.existsSync(h.folder)||available(h.cmd))
  const targets=new Set([hp('.agents/skills/fmp'),...detected.map(h=>h.skill),...(old?.locations||[])])
  const aliases=[]
  for(const p of targets){
    safe(p)
    if(stat(p)?.isSymbolicLink()){
      const target=fs.realpathSync(p)
      need(targets.has(target)&&target!==p,'Another skill is linked at '+p)
      aliases.push(p);targets.delete(p)
    }
  }
  for(const p of [...targets,shared])if(stat(p))need(old&&equal(tree(p),old.files),'Existing FMP has local changes. Kept '+p)
  const stage=fs.mkdtempSync(join(src===base?home:homedir(),'.fmp-setup-'))
  const backup=join(backupRoot,ver+'-'+randomUUID()),entries=[]
  const planned=new Set()
  function prepare(path,build){
    safe(path);need(!planned.has(path),'Duplicate target')
    planned.add(path)
    const target=join(stage,String(entries.length)),before=stamp(path)
    build(target)
    const after=stamp(target)
    if(after===before){fs.rmSync(target,{recursive:true,force:true});return}
    entries.push({path,before,after})
  }
  function file(p,contents,perms){
    need(!stat(p)||stat(p).isFile(),'Keeping the existing link at '+p)
    prepare(p,t=>fs.writeFileSync(t,contents,{mode:perms||0o600}))
  }
  try{
    const runtime=join(stage,'runtime')
    dir(join(runtime,'package/skills'))
    const skill=join(src,'package/skills/fmp')
    const names=Object.keys(tree(skill))
    need(!names.some(p=>/\.(?:blood|c|pyc|log|key|pem|env)$/i.test(p)),'Private or build file in skill')
    for(const p of ['launch.mjs','package/package.json','package/LICENSE','package/THIRD-PARTY','package/NOTICE'])fs.copyFileSync(join(src,p),join(runtime,p))
    fs.cpSync(skill,join(runtime,'package/skills/fmp'),{recursive:true})
    const portableFiles=tree(runtime)
    if(stat(join(src,'runtime.json')))need(equal(portableFiles,json(join(src,'runtime.json'))),'Extracted package differs from its file list.')
    // Preserve the exact previously verified optional acceleration library on this Mac only.
    // New machines use the normal Git path. Never distribute platform-specific linkage.
    const lib='package/skills/fmp/scripts/repository.node'
    if(!portableFiles[lib]&&old?.release?.[lib]==='599ce114ce1aa42cf15cdfab28a381b2fcbe41a00c7655e60b160c6f277b7d2f'&&process.platform==='darwin'&&process.arch==='arm64'){
      fs.copyFileSync(join(current,lib),join(runtime,lib))
      need(stamp(join(runtime,lib))==='file:'+old.release[lib],'Git library changed. Retry installation.')
    }
    const releaseFiles=tree(runtime)
    const node=process.execPath
    const launcher=join(current,'launch.mjs')
    const call=(p,argv,input='')=>{
      const r=spawnSync(node,[p,...argv],{input,encoding:'utf8',timeout:15000,cwd:stage})
      need(!r.status&&!r.error&&r.signal===null,'Command check failed for '+argv[0]);return r.stdout.trim()
    }
    const verify=p=>{
      need(call(p,['--version'])==='FMP '+ver,'Wrong version')
      need(JSON.parse(call(p,['find','--json'])).length===103,'Incomplete directory')
      need(equal(JSON.parse(call(p,['check-runs'],'[["a","1","a","1"],["a","1","a","2"]]')).stale,[false,true]),'Blood check failed')
    }
    verify(join(runtime,'launch.mjs'))
    if(stat(release))need(equal(tree(release),releaseFiles),'A different release already exists at '+release)
    else prepare(release,t=>fs.cpSync(runtime,t,{recursive:true}))
    if(!old||old.version!==ver)prepare(current,t=>fs.symlinkSync(win?release:relative(base,release),t,win?'junction':'dir'))
    const copy=join(stage,'skill')
    fs.cpSync(join(runtime,'package/skills/fmp'),copy,{recursive:true})
    const proxy=join(copy,'scripts/fmp.mjs')
    // No installer policy runs until the staged package has passed all
    // independent launch checks. Only trusted runtime paths enter this plan.
    const scripts=join(current,'package/skills/fmp/scripts')
    const load=name=>import(pathToFileURL(join(runtime,'package/skills/fmp/scripts',name+'.mjs')))
    const {advise}=await load('advisor'),{strictRecord}=await load('strict-record')
    const decide=(action,data)=>advise(action,JSON.stringify(data),1048576)
    const paths={node,launcher,windows:win,prompt:join(scripts,'prompt-entry.mjs'),
      invocation:join(scripts,'antigravity-entry.mjs'),codex:join(hosts[0].skill,'scripts/fmp.mjs'),
      claude:join(hosts[1].skill,'scripts/fmp.mjs')}
    const custom=[process.env.CODEX_HOME,process.env.CLAUDE_CONFIG_DIR].map((p,i)=>!!p&&resolve(p)!==dirname(submitTargets[i]))
    const {cmd,proxyCode,markers,clients}=decide(750,{paths,custom,slots:detected.map(h=>h.slot),
      launcherURL:pathToFileURL(launcher).href,pluginURL:pathToFileURL(join(scripts,'opencode-entry.mjs')).href})
    fs.writeFileSync(proxy,proxyCode)
    fs.chmodSync(proxy,0o700)
    for(const p of [...targets,shared])prepare(p,t=>fs.cpSync(copy,t,{recursive:true}))
    if(stat(bin)?.isSymbolicLink()){
      need([...targets].some(p=>fs.realpathSync(bin)===join(p,'scripts/fmp.mjs')),'Another command owns '+bin)
    }else{
      need(!stat(bin)||old?.commandHash===stamp(bin),'Another command owns '+bin)
      file(bin,cmd,0o700)
    }
    // Decode only the managed guidance after verifying the staged runtime.
    // Unrelated instructions, hooks, and settings never enter the decision payload.
    const events=[]
    for(const {slot,note:p} of detected){
      if(!p)continue
      const found=stat(p),regular=!found||found.isFile()
      const text=found&&regular?read(p):''
      const hits=markers.map(marker=>Math.min(2,text.split(marker,3).length-1))
      const {event,fragment,replace}=decide(751,{slot,regular,empty:!text,hits})
      events.push(event)
      if(fragment)file(p,replace===null?text+fragment:text.replace(markers[replace],fragment))
    }
    // Fixed destinations and live file checks stay here. Only the shape
    // of a managed setting and an exact match flag go to the installer.
    const destinations=[...submitTargets,oc,agy,mcp]
    const size=x=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).length:-1
    for(const {slot,name,manual,document,code,key,commands} of clients){
      const p=destinations[slot]
      if(!custom[slot]&&p!==mcp)safe(p)
      if(custom[slot]||manual){events.push(manual);continue}
      const found=stat(p),spec=pretty(document)
      let raw,doc,ours
      if(p===oc)ours=!!found?.isDirectory()&&equal(tree(p),{'package.json':hash(spec),'index.js':hash(code)})
      else{
        try{
          raw=found?found.isFile()?read(p):'':'{}'
          doc=p===mcp?JSON.parse(raw):strictRecord(raw)
        }catch{}
        if(p===agy)ours=equal(doc?.[key],document)
        else if(p===mcp)ours=equal(doc?.mcpServers?.fmp,document.mcpServers.fmp)
        else{
          const hs=doc?.hooks?.UserPromptSubmit
          ours=Array.isArray(hs)&&hs.some(s=>Array.isArray(s?.hooks)&&s.hooks.some(h=>h?.type==='command'&&commands.includes(h.command)))
        }
      }
      const fields=p===agy||p===mcp?size(doc):-1,servers=p===mcp?size(doc?.mcpServers):-1
      const taken=p===agy&&fields>=0&&Object.hasOwn(doc,key)
      const event=decide(321,{name,exists:!!found,ours,fields,servers,taken})
      events.push(event)
      if(event.change==='insert'&&p===agy&&fields>=0&&!taken){
        const pos=raw.lastIndexOf('}')
        file(p,raw.slice(0,pos)+(fields?',':'')+code+raw.slice(pos))
      }
      if(event.change==='create'&&(!found||p===mcp&&fields===1&&servers===0)){
        if(p===oc)prepare(p,t=>{dir(t);fs.writeFileSync(join(t,'package.json'),spec);fs.writeFileSync(join(t,'index.js'),code)})
        else file(p,spec)
      }
    }
    const onPath=(process.env.PATH||'').split(delimiter).some(d=>resolve(d)===dirname(bin))
    if(entries.length)file(manifest,pretty({version:ver,locations:[...targets],backup:old?.backup,undo:backup,commandHash:stat(bin)?.isSymbolicLink()?stamp(bin):'file:'+hash(cmd),files:tree(copy),release:releaseFiles}))
    const info=decide(171,{version:ver,command:bin,skills:[...targets,...aliases],events,onPath,
      preview:mode==='--plan',changes:entries.map(e=>e.path)})
    if(!entries.length||mode==='--plan'){console.log(pretty(info));return}
    dir(backup)
    fs.writeFileSync(join(backup,'changes.json'),pretty(entries))
    transaction(backup,entries,stage,()=>{
      const sample=JSON.parse(call(launcher,['suggest'],'Create a new animation with sound in a separate folder. Leave existing projects untouched.'))
      need(sample.inspiration?.directions?.length===3&&sample.inspiration?.practices?.length===3&&sample.authorized===false,'Creative entry check failed')
      verify(launcher)
      for(const p of [...targets,...aliases,shared]){
        const script=join(p,'scripts/fmp.mjs')
        need(call(script,['--version'])==='FMP '+ver,'Registration failed at '+p)
        need(equal(tree(fs.realpathSync(p)),tree(copy)),'Skill copy differs at '+p)
      }
    })
    console.log(pretty(info))
  }finally{fs.rmSync(stage,{recursive:true,force:true})}
}
try{await install()}catch(e){console.error('FMP setup stopped. '+e.message);process.exitCode=1}
