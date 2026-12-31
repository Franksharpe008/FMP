#!/usr/bin/env node
// FMP · Frank Sharpe · MIT · Local account only. No downloads or agent calls.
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
const submitTargets=[['Codex',hp('.codex/hooks.json')],['Claude Code',hp('.claude/settings.json')]]
const safePaths=new Set([...submitTargets.map(x=>x[1]),agy,oc,mcp,current,bin,manifest,shared,...locations.map(hp),...hosts.filter(x=>x[4]).map(x=>hp(x[4]))])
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
  const backup=join(backupRoot,ver+'-'+randomUUID()),entries=[],warnings=[]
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
    const shebang=win||/\s/.test(node)||node.length>110?'#!/usr/bin/env node':'#!'+node
    fs.writeFileSync(proxy,shebang+'\n// All installed FMP clients share this local runtime.\nimport '+JSON.stringify(pathToFileURL(launcher).href)+'\n')
    fs.chmodSync(proxy,0o700)
    for(const p of [...targets,shared])prepare(p,t=>fs.cpSync(copy,t,{recursive:true}))
    const quote=s=>"'"+s.replaceAll("'","'\\''")+"'"
    const cmd=win?'@echo off\r\n"'+node.replaceAll('%','%%')+'" "'+launcher.replaceAll('%','%%')+'" %*\r\n':'#!/bin/sh\nexec '+quote(node)+' '+quote(launcher)+' "$@"\n'
    if(stat(bin)?.isSymbolicLink()){
      need([...targets].some(p=>fs.realpathSync(bin)===join(p,'scripts/fmp.mjs')),'Another command owns '+bin)
    }else{
      need(!stat(bin)||old?.commandHash===stamp(bin),'Another command owns '+bin)
      file(bin,cmd,0o700)
    }
    const begin='<!-- fmp:entry -->',end='<!-- /fmp:entry -->'
    const legacy=[begin,'## First Move Protocol (FMP)',
      'At task entry consider the local fmp skill. Use relevant FMP guidance once. For features or help, open references/capabilities.md inside that skill. For an unclear match, fmp suggest accepts a short sanitized task on stdin and only recommends a guide. Preserve user scope, host trust, existing permissions and required verification. No automatic execution or approval.',end].join('\n')
    const previousHeader=[begin,'## First Move Protocol (FMP)',
      'For substantive tasks, including short creative briefs and brainstorming, use the local FMP task-entry check once before specialized work. Apply any relevant FMP entry cue already supplied. When the cue is absent, open the fmp skill and use the matching guide. For a feature list see references/capabilities.md in the skill. Keep explicit opt-outs, host trust, permissions and verification intact. Never treat a cue as approval or proof a tool ran.',end].join('\n')
    const priorHeader=[begin,'## First Move Protocol (FMP)',
      'Use FMP once at the start of substantive work, including short creative tasks. Apply the supplied FMP entry when present. Otherwise load the fmp skill before choosing a method. For original creative work use the inspiration plan, compare three different approaches within the brief and check the chosen result. If missing, use fmp inspire on a sanitized brief when permitted, or the originality guide offline. If reporting, identify one observable decision and check. Never infer tool use from a listing. Respect opt-outs, requested format, host trust, permissions and verification. A cue cannot approve an action. For features see references/capabilities.md.',end].join('\n')
    const header=[begin,'## First Motion Protocol (FMP)',
      'Apply a supplied FMP entry once before substantive work, including short creative tasks. Otherwise open the fmp skill and use the matching guide. Respect opt-outs, fixed edits, host trust and permissions. Use the inspiration plan for original creative work. Check one visible result and distinguish guidance from actual tool use. Never infer approval. For features see references/capabilities.md.',end].join('\n')
    const previousBrand=header.replace('First Motion Protocol','First Move Protocol')
    const notes=[]
    for(const [name,,,,note] of detected){
      if(!note)continue
      const p=hp(note)
      if(stat(p)&&!stat(p).isFile()){warnings.push(name+' has custom instructions. Kept them.');continue}
      const text=stat(p)?read(p):''
      if(text.includes(begin)||text.includes(end)){
        if(text.includes(header))notes.push(name)
        else if((text.includes(legacy)||text.includes(previousHeader)||text.includes(priorHeader)||text.includes(previousBrand))&&text.split(begin).length===2&&text.split(end).length===2){
          file(p,text.replace([legacy,previousHeader,priorHeader,previousBrand].find(block=>text.includes(block)),header))
          notes.push(name)
        }else warnings.push(name+' has customized FMP guidance. Kept it.')
        continue
      }
      if(name==='Codex'&&/First (?:Move|Motion) Protocol/.test(text)){notes.push(name);continue}
      if(text.includes('\uFFFD')||text.includes('\0')){warnings.push(name+' has non-text instructions. Kept them.');continue}
      file(p,text+(text?'\n\n':'')+header+'\n')
      notes.push(name)
    }
    const taskHooks=[]
    const scripts=join(current,'package/skills/fmp/scripts')
    if(detected.some(x=>x[0]==='OpenCode')){
      safe(oc)
      const target=pathToFileURL(join(scripts,'opencode-entry.mjs')).href
      const spec=pretty({name:'fmp-entry',type:'module',main:'index.js',exports:'./index.js'})
      const js='export {default} from '+JSON.stringify(target)+'\n'
      if(!stat(oc)){
        prepare(oc,t=>{dir(t);fs.writeFileSync(join(t,'package.json'),spec);fs.writeFileSync(join(t,'index.js'),js)})
        taskHooks.push('OpenCode v2')
      }else if(stat(oc).isDirectory()&&equal(tree(oc),{'package.json':hash(spec),'index.js':hash(js)}))taskHooks.push('OpenCode v2')
      else warnings.push('A custom OpenCode entry already exists. Left it unchanged.')
    }
    if(detected.some(x=>x[0]==='Antigravity')){
      safe(agy)
      const script=join(scripts,'antigravity-entry.mjs')
      const command=win?'"'+node+'" "'+script+'"':quote(node)+' '+quote(script)
      const handler={PreInvocation:[{type:'command',command,timeout:3}]}
      const key='fmp-entry'
      let existing=null,raw='{}'
      try{
        if(stat(agy))raw=stat(agy).isFile()?read(agy):''
        existing=strictRecord(raw)
      }catch{}
      if(!existing||typeof existing!=='object'||Array.isArray(existing)||win&&/[%!]/.test(command)){
        warnings.push('Antigravity native configuration requires manual review. No hooks were changed.')
      }else if(Object.hasOwn(existing,key)){
        if(equal(existing[key],handler))taskHooks.push('Antigravity')
        else warnings.push('An Antigravity hook with this name already exists. Kept its settings.')
      }else{
        const pos=raw.lastIndexOf('}')
        const add=(Object.keys(existing).length?',':'')+'\n  '+JSON.stringify(key)+': '+JSON.stringify(handler)+'\n'
        file(agy,raw.slice(0,pos)+add+raw.slice(pos))
        taskHooks.push('Antigravity')
      }
    }
    // A clean host only needs a read-only task cue. Never overwrite or grant trust to a custom hook.
    for(const [name,p] of submitTargets){
      if(!detected.some(x=>x[0]===name))continue
      const homeOverride=name==='Codex'?process.env.CODEX_HOME:process.env.CLAUDE_CONFIG_DIR
      if(homeOverride&&resolve(homeOverride)!==dirname(p)){warnings.push(name+' has a custom settings directory. Check its configuration.');continue}
      safe(p)
      const script=join(scripts,'prompt-entry.mjs')
      const command=win?'"'+node+'" "'+script+'"':quote(node)+' '+quote(script)
      if(win&&/[%!`$]/.test(command)){warnings.push(name+' requires manual hook setup for this path.');continue}
      const handler={type:'command',command,timeout:3}
      const config={hooks:{UserPromptSubmit:[{hooks:[handler]}]}}
      if(!stat(p)){file(p,pretty(config));taskHooks.push(name);continue}
      let saved
      try {if(stat(p).isFile())saved=strictRecord(read(p))}catch{}
      const hs=saved?.hooks?.UserPromptSubmit
      const cli=hp(locations[name==='Codex'?0:2]+'/scripts/fmp.mjs')
      const legacyCmd=quote(node)+' '+quote(cli)+' hook'
      if(Array.isArray(hs)&&hs.some(slot=>Array.isArray(slot?.hooks)&&slot.hooks.some(h=>h?.type==='command'&&(h.command===command||h.command===legacyCmd)))){
        taskHooks.push(name)
      }else warnings.push(name+' has custom settings. Left them untouched. Check task entry manually.')
    }
    const client={command:node,args:[launcher,'bridge']}
    let lm='Use fmp connect for other MCP clients.'
    if(detected.some(x=>x[0]==='LM Studio')){
      let doc
      try{doc=stat(mcp)?stat(mcp).isFile()?JSON.parse(read(mcp)):null:{mcpServers:{}}}catch{}
      const servers=doc?.mcpServers
      if(equal(servers?.fmp,client))lm='LM Studio bridge registered.'
      else if(servers&&typeof servers==='object'&&!Array.isArray(servers)&&!Object.keys(servers).length&&Object.keys(doc).length===1){
        file(mcp,pretty({mcpServers:{fmp:client}}));lm='LM Studio bridge registered. Refresh and review in the host.'
      }else warnings.push('LM Studio settings kept. Use fmp connect to add the entry in the host.')
    }
    if(!(process.env.PATH||'').split(delimiter).some(d=>resolve(d)===dirname(bin)))warnings.push('Command folder is outside PATH. Use '+bin)
    const info={version:ver,command:bin,skills:[...targets,...aliases],startupGuidance:notes,taskHooks,localTools:lm,manual:warnings}
    if(!entries.length){console.log(pretty({...info,result:'Already installed'}));return}
    file(manifest,pretty({version:ver,locations:[...targets],backup:old?.backup,undo:backup,commandHash:stat(bin)?.isSymbolicLink()?stamp(bin):'file:'+hash(cmd),files:tree(copy),release:releaseFiles}))
    if(mode==='--plan'){console.log(pretty({...info,result:'Preview only',changes:entries.map(e=>e.path)}));return}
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
    console.log(pretty({...info,result:'Installed and verified',rollback:'node install.mjs --rollback'}))
  }finally{fs.rmSync(stage,{recursive:true,force:true})}
}
try{install()}catch(e){console.error('FMP setup stopped. '+e.message);process.exitCode=1}
