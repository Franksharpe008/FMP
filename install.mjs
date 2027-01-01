#!/usr/bin/env node
// FMP · Frank Sharpe · MIT · Local account only. No downloads or agent calls.
import {advise} from './package/skills/fmp/scripts/advisor.mjs'
import {strictRecord} from './package/skills/fmp/scripts/strict-record.mjs'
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
const locations=['.codex/skills/fmp','.agents/skills/fmp','.claude/skills/fmp','.gemini/config/skills/fmp','.config/opencode/skills/fmp','.qwen/skills/fmp','.hermes/skills/fmp','.lmstudio/skills/fmp']
const hosts=[
  ['Codex','.codex','codex',0,'.codex/AGENTS.md'],
  ['Claude Code','.claude','claude',2,'.claude/CLAUDE.md'],
  ['Antigravity','.gemini','agy',3,'.gemini/AGENTS.md'],
  ['OpenCode','.config/opencode','opencode',4,'.config/opencode/AGENTS.md'],
  ['Qwen','.qwen','qwen',5,'.qwen/QWEN.md'],
  ['Hermes','.hermes','hermes',6],
  ['LM Studio','.lmstudio','lms',7],
  ['Pi','.pi','pi',1,'.pi/agent/AGENTS.md'],
  ['Copilot','.copilot','copilot',1,'.copilot/copilot-instructions.md'],
  ['Kimi','.kimi','kimi',1]
]
const mcp=hp('.lmstudio/mcp.json'),shared=join(base,'skill')
const agy=hp('.gemini/config/hooks.json'),oc=hp('.config/opencode/plugins/fmp-entry')
const submitTargets=[hp('.codex/hooks.json'),hp('.claude/settings.json')]
const safePaths=new Set([...submitTargets,agy,oc,mcp,current,bin,manifest,shared,...locations.map(hp),...hosts.filter(x=>x[4]).map(x=>hp(x[4]))])
function safe(p){
  need(safePaths.has(p)||dirname(p)===join(base,'releases')&&/^\d+\.\d+\.\d+[-a-z.0-9]*$/.test(p.slice(dirname(p).length+1)),'Unrecognized FMP location')
  for(let q=dirname(p);q!==home;q=dirname(q)){
    need(q!==dirname(q)&&!stat(q)?.isSymbolicLink(),'Check linked parent '+q+' before installing')
  }
}
function move(a,b){
  dir(dirname(b))
  fs.renameSync(a,b)
}
function rollback(backup,entries){
  for(const [i,e] of entries.entries()){
    safe(e.path)
    need(stamp(e.path)===e.after,'Changed since install. Keeping '+e.path)
    need(stamp(join(backup,'previous',String(i)))===e.before,'Previous files changed at '+e.path)
  }
  const done=[]
  const retired=join(backup,'retired-'+randomUUID())
  try{
    for(const [i,e] of [...entries.entries()].reverse()){
      const orig=join(backup,'previous',String(i)),dest=join(retired,String(i))
      move(e.path,dest)
      done.unshift([dest,e.path])
      if(e.before!==null){move(orig,e.path);done.unshift([e.path,orig])}
    }
  }catch(error){for(const [a,b] of done)move(a,b);throw error}
  console.log('FMP changes rolled back. Previous files restored. Refresh open clients.')
}
function available(cmd){
  return (process.env.PATH||'').split(delimiter).filter(isAbsolute).some(d=>
    (win?['.exe','.cmd','.bat','']:['']).some(ext=>fs.existsSync(join(d,cmd+ext))))
}
function install(){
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
  const detected=hosts.filter(([,folder,cmd])=>fs.existsSync(hp(folder))||available(cmd))
  const targets=new Set([hp(locations[1]),...detected.map(x=>hp(locations[x[3]])),...(old?.locations||[])])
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
    const decide=(action,data)=>advise(action,JSON.stringify(data),1048576)
    const paths={node,launcher,windows:win,prompt:join(scripts,'prompt-entry.mjs'),
      invocation:join(scripts,'antigravity-entry.mjs'),codex:hp(locations[0]+'/scripts/fmp.mjs'),
      claude:hp(locations[2]+'/scripts/fmp.mjs')}
    const custom=[process.env.CODEX_HOME,process.env.CLAUDE_CONFIG_DIR].map((p,i)=>!!p&&resolve(p)!==dirname(submitTargets[i]))
    const {cmd,proxyCode,guide,clients}=decide(320,{selection:{paths,custom,detected:detected.map(h=>h[0])},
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
    const {begin,end,current:header,previous}=guide,events=[]
    for(const [name,,,,note] of detected){
      if(!note)continue
      const p=hp(note),found=stat(p),regular=!found||found.isFile()
      const text=found&&regular?read(p):''
      const count=marker=>Math.min(2,text.split(marker,3).length-1)
      const old=previous.find(block=>text.includes(block))
      const {event,fragment}=decide(221,{name,regular,empty:!text,starts:count(begin),stops:count(end),current:text.includes(header),
        known:!!old,branded:/First (?:Move|Motion) Protocol/.test(text),binary:/[\uFFFD\0]/.test(text)})
      events.push(event)
      if(fragment)file(p,old?text.replace(old,fragment):text+fragment)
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
    const undo=[]
    try{
      for(const [i,e] of entries.entries()){
        const t=join(stage,String(i)),prev=join(backup,'previous',String(i))
        need(stamp(e.path)===e.before,'Changed during installation. Retry after checking '+e.path)
        if(e.before!==null){move(e.path,prev);undo.unshift([prev,e.path])}
        move(t,e.path);undo.unshift([e.path,t])
      }
      const sample=JSON.parse(call(launcher,['suggest'],'Create a new animation with sound in a separate folder. Leave existing projects untouched.'))
      need(sample.inspiration?.directions?.length===3&&sample.inspiration?.practices?.length===3&&sample.authorized===false,'Creative entry check failed')
      verify(launcher)
      for(const p of [...targets,...aliases,shared]){
        const script=join(p,'scripts/fmp.mjs')
        need(call(script,['--version'])==='FMP '+ver,'Registration failed at '+p)
        need(equal(tree(fs.realpathSync(p)),tree(copy)),'Skill copy differs at '+p)
      }
    }catch(e){for(const [a,b] of undo)move(a,b);throw e}
    console.log(pretty(info))
  }finally{fs.rmSync(stage,{recursive:true,force:true})}
}
try{install()}catch(e){console.error('FMP setup stopped. '+e.message);process.exitCode=1}
