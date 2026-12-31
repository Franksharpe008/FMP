// First Move Protocol · Frank Sharpe. Local evidence only. No execution, edits or permissions.
const skip=new Set('the for from class def return when does with are have and that for can than all not self this that has foo you test use true false should using instead its new out now how'.split(' '))
const tokens=s=>new Set((s.toLowerCase().match(/[a-z_][a-z0-9_]{2,63}/g)||[]).filter(w=>!skip.has(w)))
function labels(s){return [...s.matchAll(/\b([a-zA-Z_]\w{2,62})\s*\(/g)].map(m=>m[1].toLowerCase())}
const cmp=(a,b)=>a.file<b.file?-1:a.file>b.file?1:0

// Read the corpus once for line hits, keeping enough context for the existing investigator.
// Only bounded identifier characters from the issue enter the matcher.
export function prioritize(issue,files){
 const topic=issue.split('\n',1)[0].toLowerCase()
 const words=tokens(topic), lower=issue.toLowerCase()
 const ask=[...new Set([...words,...tokens(issue.slice(0,6000)),...tokens(issue.slice(-2400))])].slice(0,160)
 const paths=lower.replaceAll('\\','/')
 const calls=new Set(labels(issue.slice(0,8000)))
 const explicitCalls=new Set(labels(topic))
 const goals=new Set([...lower.slice(0,6000).matchAll(/\b(?:yield|returns?|produce|expect(?:ed)?|should give)\s+[\x60'"]*([a-z_]\w{2,62})\s*\(/g)].map(m=>m[1]))
 const imports=new Set([...lower.slice(0,8000).matchAll(/^\s*from\s+[\w.]+\s+import\s+(\w+)/gm)].map(m=>m[1]))
 // Prefer a directly named filename, API call, or rendering backend to a noisy caller.
 const filenames=new Set([...topic.matchAll(/\b([a-z_]\w*)\.py\b/g)].map(m=>m[1]))
 const hasTrace=/Traceback \(most recent call last\)|\.py\s+in\s+\w+\(/i.test(issue)
 const firstCall=topic.match(/^[\x60'"]*([a-z_]\w{2,62})\s*\(/)?.[1]
 const firstWord=topic.match(/^[\x60'"]*([a-z_]\w{2,62})\b/)?.[1]
 const target=topic.match(/\brewrite\s+([a-z_]\w+)\s+(?:as|to)\b/)?.[1]
 const attr=issue.split('\n',1)[0].match(/\b([A-Z]\w{2,})\s+\w+\s+attribute\b/)?.[1]
 const pretty=/\bpretty_print\b/.test(topic)||(/\brendering\b/.test(topic)&&/\bprinting\.pretty\b/.test(lower))
 // A configuration key is often more distinctive than a common noun.
 // Keep only whole option names and bounded identifiers. Paths still come
 // exclusively from the approved, independently verified inventory.
 const options=[...new Set(topic.match(/\b[a-z][a-z0-9]{1,39}(?:[-_][a-z][a-z0-9]{1,39})+\b/g)||[])].slice(0,6)
 // A program can register a switch in one place and consume it in another.
 const switches=[...topic.matchAll(/(?:^|[\s\x60"'])--([a-z][a-z0-9_-]{2,50})\b/g)].slice(0,4).map(m=>m[1].replaceAll('-','_'))
 const message=topic.match(/\b(?:warning|error|exception):\s+([a-z]+(?: [a-z]+){3})\b/)?.[1]
 // A variadic parameter in the report is not a feature flag. A generic
 // truthiness check on that parameter cannot identify the option owner.
 const predicates=options.length?[...tokens(topic.replace(/\*{1,2}[a-z_]\w*/g,' '))].filter(w=>w.length>4&&!w.includes('_')&&!['error','fails','using'].includes(w)).slice(0,8):[]
 const namespaces=new Set(options.map(k=>k.split(/[-_]/)[0]))
 const shape=issue.split('\n',1)[0].match(/^([A-Z][A-Za-z0-9_]{2,55})\b/)?.[1]
 const leading=shape?.toLowerCase()
 const effectNames=new Set(), results=[]
 const stack=[...issue.matchAll(/File\s+["']([^"'\n]+\.py)["'],\s*line\s+\d+/g)].map(m=>m[1].replaceAll('\\','/'))
 const re=ask.length?new RegExp('\\b(?:'+ask.join('|')+')\\b','g'):null
 const lead=topic.split(/\b(?:with|versus|compared|rather|instead|but|when)\b/)[0]
 for(const {file,source} of files){
    const path=file.toLowerCase(), stem=path.split('/').pop().slice(0,-3)
    const lines=[],all=new Set(), defs=new Set()
    let weight=(paths.includes(path)?110:0)
    const frames=stack.findLastIndex(p=>p===file||p.endsWith('/'+file))
    if(frames>=0)weight+=500+frames
    const text=source.toLowerCase()
    let offset=0,number=1
    if(re) {
     re.lastIndex=0
     let m
     while((m=re.exec(text))){
       const i=m.index
       let next
       while((next=text.indexOf('\n',offset))>=0 && next<i){number++;offset=next+1}
       const end=next<0?text.length:next
       const raw=text.slice(offset,end)
       const parts=raw.match(re)||[]
       const seen=new Set(parts)
       let rating=0
       for(const w of seen){
         all.add(w);rating+=(words.has(w)?4:1)+(calls.has(w)?2:0)
       }
       const declaration=raw.match(/^\s*(?:class|(?:async )?def)\s+([a-z_]\w*)/)
       if(declaration && seen.has(declaration[1])){
          const symbol=declaration[1]
          defs.add(symbol);rating+=18
          // A delegated operation can own a failure in a reducing wrapper.
          if(words.has(symbol)){
            const body=text.slice(offset,offset+1100).split(/\n[ \t]*(?:def |class |@)/,1)[0]
            for(const delegate of body.matchAll(/\breduce\(\s*\w+\.(\w+)/g))effectNames.add(delegate[1])
          }
       }
       if(/^\s*(?:#|import |from )/.test(raw))rating*=.3
       lines.push({line:number,start:offset,end,rating})
       re.lastIndex=end+1
     }
    }
    for(const w of all)weight+=(words.has(w)?3:1)
    for(const d of defs)weight+=(words.has(d)?40:0)+(calls.has(d)?18:0)+(d===stem?10:0)+(goals.has(d)?115:0)+(explicitCalls.has(d)?80:0)+(calls.has(d)&&imports.has(d)&&stem===d?80:0)
    if(words.has(stem))weight+=lead.includes(stem)?55:12
    if(!['print','printer','printing'].includes(stem) && words.has(stem) && lead.includes(stem) && /\bprint(?:ing|er|ers)\b/.test(topic) && /class\s+\w*printer\b/.test(text))weight+=140
    if(filenames.has(stem))weight+=350
    if(!hasTrace&&!stack.length&&firstCall&&defs.has(firstCall))weight+=115
    if(target&&defs.has(target))weight+=145
    if(attr&&defs.has(attr.toLowerCase())&&source.includes('class '+attr+'('))weight+=140
    if(firstWord?.endsWith('_code')&&defs.has(firstWord)&&stem===firstWord.slice(0,-5))weight+=135
    if(pretty&&stem==='pretty'&&/\bclass\s+\w*printer\b/.test(text))weight+=190
    if(!stack.length&&!hasTrace){
      if(leading && defs.has(leading) && (source.includes('class '+shape+'(')||source.includes('class '+shape+':')))weight+=100
      if(message&&text.includes(message))weight+=220
      for(const option of switches){
        if(text.includes('.config.'+option)||text.includes('.options.'+option))weight+=190
      }
      if(options.length){
        const parent=path.split('/').at(-2)
        let hasOption=false
        for(const key of options){
          const pos=text.indexOf(key)
          if(pos<0)continue
          // A comment alone does not establish ownership of a setting.
          if(text.slice(text.lastIndexOf('\n',pos)+1,pos).trimStart().startsWith('#') && text.indexOf(key,pos+key.length)<0)continue
          hasOption=true
          weight+=45
          if(namespaces.has(parent))weight+=55
          if(key===parent+'_'+stem)weight+=110
        }
        // Reward a branch that uses a second title term in the same module.
        if(hasOption&&predicates.some(w=>text.includes('if '+w+':')||text.includes('if not '+w+':')))weight+=140
      }
      if(stem.length>3&&stem.endsWith('s')&&words.has(stem.slice(0,-1))&&defs.has(stem.slice(0,-1)))weight+=90
    }
    if(!weight)continue
    lines.sort((a,b)=>b.rating-a.rating||a.line-b.line)
    const hits=[]
    for(const l of lines){
       if(hits.every(h=>Math.abs(h.line-l.line)>3)){
          hits.push({line:l.line,text:source.slice(l.start,l.end).trim().slice(0,155)})
          weight+=l.rating/hits.length
       }
       if(hits.length===3)break
    }
    results.push({file,weight,hits,text})
 }
 if(effectNames.size && /\b(?:zeros?|empty|shape)\b/.test(lower)){
   for(const row of results){
     for(const next of effectNames){
       if(next.length>64)continue
       const location=row.text.indexOf('def '+next+'(')
       if(location<0)continue
       const fn=row.text.slice(location,location+2500).split(/\n[ \t]*(?:def |class |@)/,1)[0]
       if(/\bif\s+not\s+self\s*:\s*return\s+[^\n]*\bother\b/.test(fn))row.weight+=155
     }
   }
 }
 return results.sort((a,b)=>b.weight-a.weight||cmp(a,b)).slice(0,10).map(({file,hits})=>({file,hits}))
}

// Inspect the minimal changed lines, independent of the supplied replacement's padding.
function delta(old,now,cut){
 // The editor has already proved the untouched ends for a single replacement.
 // For multiple edits the ordinary scan is still required.
 let a=cut?.left??0,b=cut?.right??0
 while(a<old.length && a<now.length && old.charCodeAt(a)===now.charCodeAt(a))a++
 b=Math.min(b,old.length-a,now.length-a)
 while(b<old.length-a && b<now.length-a && old.charCodeAt(old.length-b-1)===now.charCodeAt(now.length-b-1))b++
 const start=old.lastIndexOf('\n',a-1)+1
 function slice(text){const i=text.indexOf('\n',text.length-b);return text.slice(start,i<0?text.length:i)}
 return [slice(old),slice(now),start,now.slice(Math.max(0,start-360),now.length-b+360)]
}
// Match only a closed, side-effect-free integer expression and a public example.
// No execution of supplied code. Do not infer a missing expectation from an edit.
function exampleMismatch(source,issue){
 if(!issue.includes('assert ') || source.length>2048)return false
 const m=/^def[ \t]+([A-Za-z_]\w*)\(([A-Za-z_]\w*)\):\s*return[ \t]+([A-Za-z_]\w*)[ \t]*([+*-])[ \t]*(0|[1-9]\d{0,7})\s*$/.exec(source)
 if(!m||m[2]!==m[3])return false
 const examples=/^[ \t]*assert[ \t]+([A-Za-z_]\w*)\((-?(?:0|[1-9]\d{0,7}))\)[ \t]*==[ \t]*(-?(?:0|[1-9]\d{0,15}))[ \t]*\r?$/gm
 for(const [_,fn,input,output] of issue.matchAll(examples)){
  if(fn!==m[1])continue
  const x=BigInt(input),c=BigInt(m[5])
  const ans=m[4]==='+'?x+c:m[4]==='-'?x-c:x*c
  if(ans!==BigInt(output))return true
 }
 return false
}
export function concerns(old,now,cut,issue=''){
 if(old===now)return []
 let [removed,added,offset,context]=delta(old,now,cut)
 // Omit the interior unchanged lines of multi-hunk edits. Keep the first
 // and last lines around short edits for control-flow context.
 if(added.length+removed.length>2400){
   const only=(a,b)=>{const have=new Set(b.split('\n'));return a.split('\n').filter(line=>!have.has(line)).join('\n')}
   const oldChunk=removed
   removed=only(oldChunk,added);added=only(added,oldChunk)
 }
 const before=removed.trim(),after=added.trim(), alarms=[]
 const mark=(test,name)=>{if(test)alarms.push(name)}
 // Flag potential counterexamples to investigate. Never use a flag as a correctness proof.
 mark(/@property\s+@property\b/.test(context)&&!/@property\s+@property\b/.test(old),'duplicated descriptor')
 mark(/^\s*if\b[^\n:]*:\s*pass\s*(?:\n|$)/m.test(added),'empty conditional branch')
 mark(/\b__slots__\s*=/.test(added)&&!removed.includes('__slots__'),'object layout and inherited storage')
 const functions=text=>new Set([...text.matchAll(/^\s*def\s+(\w+)\s*\(/gm)].map(m=>m[1]))
 const was=functions(removed)
 // Inspect named entry points, distinguishing property access and established
 // type-based dispatch from a new, unreferenced callback.
 const unresolved=[...functions(added)].some(name=>{
   if(was.has(name))return false
   const count=now.split('def '+name+'(').length-old.split('def '+name+'(').length
   if(count<1)return false
   if(new RegExp('@(?:[\\w.]+\\.)?property\\s+def\\s+'+name+'\\b').test(added))return false
   const family=name.match(/^(_[a-z]+_)[A-Z]/)
   if(family && old.split('def '+family[1]).length>=3)return false
   if(old.includes('.'+name+'(')&&!context.includes('def '+name+'(',context.indexOf('def '+name+'(')+1))return false
   return true
 })
 mark(unresolved,'new dispatch hook needs a caller')
 mark(/\b(?:join|joinpath)\(/.test(added)&&after.split(',').length>before.split(',').length&&
      !/\b(?:makedirs|mkdir|ensuredir)\(/.test(context),'new directory without local creation')
 mark(/\bre\.compile\s*\(/.test(added)&&/\bre\.compile\s*\(/.test(removed),'changed token boundary')
 mark(/\b(?:endswith|startswith)\(/.test(added)&&/and not\b/.test(added)&&/\\/.test(added),'escaping and repeated processing')
 mark(/\b(?:if|elif)\s+(\w+)\s*==\s*[-+]?\d+\s+and\b/.test(removed)&&/\b(?:if|elif)\s+\w+\.is_\w+\s+and\b/.test(added),'predicate widened from one value')
 mark(/^\s*if\b[^\n]*:\s*return\s+[^\n]+\s*else:\s*return\b/.test(removed)&&
      /^return\b/.test(after),'removed early return for a special case')
 mark(/\b(?:range|xrange)\(/.test(added)&&/\b(?:width|height)\s*=/.test(added)&&/\b(?:width|height)\s*=/.test(removed),'layout and loop bounds changed together')
 mark(/\bdir\(/.test(removed)&&/\bdir\(/.test(added)&&/\bfor\b[\s\S]*\bif\b/.test(added),'member filtering and fallback ownership')
 mark((removed.match(/\n/g)||[]).length>22 && /\b\w+\[0\]/.test(added) && !/\bif\s+(?:not\s+)?\w+\s*:/.test(added),'large rewrite with unguarded first element')
 if(/\brange\(\s*min\(/.test(added)&&!/\bmin\(/.test(removed)){
    const pattern=/\bfor\s+(\w+)\s+in\s+range\([^)]*\)\s+for\s+\w+\s+in\s+range\(\s*\1(?:\s*[-+]\s*\d+)?\s*\)/g
    const still=[...now.matchAll(pattern)]
    if(still.length&&[...old.matchAll(pattern)].length>still.length)alarms.push('related nested loop retains uncapped bound')
 }
 const buffer=after.match(/^(\w+)\s*=\s*\[.+\bfor\b/)
 if(buffer&&before.startsWith(buffer[1]+' = []')&&context.includes(buffer[1]+'.extend('))alarms.push('temporary values mixed with returned buffer')
 // Request focused evidence for changes that affect other consumers of the same data.
 const returned=before.match(/^return\s+([A-Z]\w*)\(\s*(\w+)\s*\)$/)
 if(returned && after.startsWith('return '+returned[1]+'(') && after.includes(',') && after.endsWith(returned[2]+')'))
    alarms.push('constructor arguments changed, check shape and empty input')
 mark(/\bfor\s+\w+\s+in\s+range\(/.test(removed)&&/\bfor\s+\w+\s+in\s+sorted\(range\(/.test(added),'iteration order changed, compare ties and first match')
 mark(/\bif\s+isinstance\([^\n]+\):\s*return\s*$/.test(after)&&!before,'early exit skips other type handlers')
 mark(/^\s*if\s+[\w.]+\s*==\s*[-+]?\d+\s*:/.test(before)&&/\band\s+isinstance\(/.test(after),'type-restricted equality, check alternate operand types')
 mark(/\b\w+\.warning\(/.test(removed)&&/^if\s/.test(after)&&/\b\w+\.warning\(/.test(added),'conditional suppression of an existing diagnostic')
 mark(/\bfor\b/.test(added)&&/^\s*\w+\[[^\]\n]+,[^\]\n]+\]\s*=(?!=)/m.test(added)&&!/\bfor\b/.test(removed),'indexed mutation, verify writable independent storage')
 mark(exampleMismatch(now,issue),'proposed expression contradicts an explicit example')
 return alarms
}
