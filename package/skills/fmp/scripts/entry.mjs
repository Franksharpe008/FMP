import {creativeTokens,skipEntry} from './creative-intent.mjs'
// FMP · Frank Sharpe · MIT
// Local metadata only. No prompt interpolation, file discovery, command execution or grants.
// Keep all names and signatures explicit. A suggested action is never a shell command to run.
const records=[]
function group(guide, lines) {
  for (const line of lines.trim().split('\n')) {
    const [usage,purpose,keys='']=line.split('|')
    const name=usage.match(/^(?:dev |team |current )?[a-z-]+/)[0]
    records.push(Object.freeze({name,usage:'fmp '+usage,purpose,guide:guide.startsWith('/')?guide.slice(1):'references/'+guide+'.md',keys}))
  }
}
group('portable', 'prompt|Read a sanitized task on stdin and print a plain suggestion for a text host.|offline local models guidance\nconnect|Print local MCP client settings without editing any settings.|integration mcp setup local model\nbridge|Serve read-only directory, suggestion and Blood checks over local MCP stdio.|mcp tools adapter local model')
group('entry', 'find [WORDS] [--json]|Search all capabilities by task or name.|search list features catalog directory commands\nsuggest|Get a read-only recommendation from a plain task on stdin.|recommend choose navigate')
group('entry', 'start|Read relevant checks and recommend a guide from a short task on stdin.|first move advice prompt begin\nscan [DIR]|Identify repository languages, tests and entry points.|codebase map inspect project\nscan-many DIR...|Inspect multiple approved repositories.|repos languages bulk\naudit [FILE]|Check a repository inventory or workflow alerts for omissions.|failed builds superseded ci notices\ndemo|See the local example workflow.|demonstrate example\ncheckup|Try a correction in a fresh local process.|offline test health')
group('continuity', 'resume|Read the current project checkpoint.|continue session memory handoff pick up\npending|See the next unfinished step.|remaining outstanding next\nrecent|List recent checkpoints.|history prior sessions\ncheckpoint|Save authorized progress with the current revision on stdin.|save remember handoff progress\npreferences|Record confirmed user preferences on stdin.|style person\nforget work|Clear an authorized work or person record using its revision.|remove preferences person\nprepare|Add current context to a task on stdin.|handoff prompt\nverify-pending|Compare a proposed next step to current progress.|stale revision\nfiles|Filter a JSON list of CSV filenames on stdin.|extension suffix\npractice|Exercise the filename check on synthetic cases.|csv trial')
group('activation', 'config HOST|Preview host configuration for Codex or Claude.|enable hooks setup\nattach HOST --project|Install a separately approved hook in a project.|codex claude activate\ndetach HOST --project|Remove an exact matching hook with permission.|uninstall deactivate\nhook|Process an approved host event on stdin.|automatic pretool activation\nready|Check queue dependencies, holds and shared resources.|schedule prerequisites tasks')
group('evidence', 'review FILE|Inspect lesson evidence before adoption.|learn validate correction\nadopt FILE CODE|Store a reviewed lesson with explicit approval.|learn confirmation\nlist|Show active approved lessons in this scope.|corrections memory\nretire ID|Withdraw a lesson in the current scope.|revoke obsolete\nrevert ID|Restore a prior lesson version.|rollback undo\nlibrary|Inspect the local lesson library.|obsidian notes recall')
group('live', 'first|Retrieve checked methods for a structured job on stdin.|reuse verified lessons\nunlearn FIELD|Retire a learned field rule.|withdraw revoke\nlive|Read revisioned checks as JSON lines on stdin.|ongoing updates stream changes')
group('discovery', 'discover|Infer a bounded transformation from examples on stdin.|learn pattern lists\napply|Use a saved method on a new input on stdin.|transform examples\nchallenge|Check a method against a counterexample.|contradiction boundaries\nresearch|Launch a bounded local search using a specification on stdin.|background job\nstatus JOB|Check a research job using its returned job ID.|research progress')
group('efficiency', 'plan FILE [EDIT]|Plan dependencies and identify reusable work.|incremental invalidation\nroute SCOPE RECORD|Compare previously measured routes for a scope.|choose path history timing\nimprove FILE...|Compare the results of successive trials.|optimize speed efficiency\nheadroom [FILE]|Estimate the remaining potential gain.|performance speed bottleneck')
group('gains','gains|Audit matched comparisons including held-out trials.|benchmark speed performance accuracy')
group('resolve','check-runs [FILE]|Check paired run and version identifiers for stale results.|mismatch restart revision\nresolve [FILE]|Check exact rules for prices, filenames, versions or frames.|protected prices sampling')
group('originality','inspire [VARIATION]|Explore creative directions from a brief on stdin.|art music sound motion video film animation writing design story website ui song audio concept\noriginality FILE...|Compare alternatives to earlier work.|creative repeated layout similarity novelty\nprinciples|Browse source studies and creative principles.|ideas creative inspiration architecture\nstudio PLAN [OBSERVATIONS]|Check a studio plan against supplied observations.|quality animation film video audio render blender frames\nrestart PLAN|Start a fresh studio attempt from a plan.|creative retry')
group('cycle','cycle|Check independent work or compare improvements using JSON on stdin.|quality workflow verify')
group('adapt','adapt [FILE]|Review repeated source lookups and paired trials.|optimize repeated code')
group('batches','reconcile EXPECTED.csv RETURNED.csv|Compare expected and returned rows, including protected exceptions.|batch mismatch compare csv missing stale duplicates')
group('onboard','onboard EXPECTED.csv RETURNED.csv|Propose or verify a mapping for differing column headers.|csv aliases map columns')
group('/companions/roll-call/GUIDE.md','roll-call check ...|Detect missing, duplicated or unfinished items in a batch.|roll call coverage skipped omissions jobs')
group('/companions/scratch-that/GUIDE.md','scratch-that ...|Check changes to documents and preserve protected exceptions.|scratch that invoice purchase order pdf word excel fees document revision')
group('exchange','exchange [--verify]|Check a cross-agent receipt against current evidence.|handoff stale verify receiver approval')
group('readiness','team|Inspect readiness and plan agent assignments.|coordination workers teams\nteam assess|Check a packet of current evidence.|readiness\nteam receive|Recheck a handoff at the receiving agent.|receiver verification\nteam route|Recommend assignments from a supplied policy.|routing scheduling')
group('team','team gather -- EXEC|Collect proposals from authorized workers.|parallel isolated\nteam export PATH|Prepare an optional connector in a new folder.|codex claude opencode plugin')
group('shop','shop [--verify]|Schedule or recheck multi-stage job-shop operations.|machines durations makespan production replan')
group('shift','shift [--verify]|Check a constrained machine shift.|schedule resource planner')
group('current','current|Inspect or maintain the version watch list.|updates watch source\ncurrent status|Read the current watch list.|version\ncurrent refresh|Refresh approved public source metadata.|updates')
group('development', 'dev|Inspect the software development workflow.|coding development')
const dev={
  approve:'Record a real plan approval',board:'Inspect tasks and owners','branch-packet':'Inspect a branch work packet','branch-review':'Record a branch review',catalog:'List development procedures',checkup:'Check a handoff in an isolated project',claim:'Record assignment of a task',conduct:'Coordinate an authorized Python repair with tests and review',debug:'Record debugging evidence',design:'Compare design alternatives',diagnose:'Inspect the current failure',dispatch:'Coordinate worker assignments',evolve:'Compare repair methods',examples:'Select approved acceptance examples',finish:'Record a proposed disposition',focus:'Locate the Python source of a bug',guide:'Read a development procedure',handoff:'Inspect delivery evidence',history:'Read development history',improve:'Manage a measured repair series',isolate:'Inspect isolation requirements',packet:'Read task context',park:'Pause current work',plan:'Plan implementation steps',reopen:'Reopen work for correction',repair:'Prepare or screen a proposed patch',respond:'Record a response to review',review:'Record independent review evidence',run:'Run an authorized test stage',session:'Reuse a controller for fixed test commands',status:'Read software project progress','verify-handoff':'Recheck delivery against current work'
}
for (const [action,label] of Object.entries(dev)){
  const guide=({focus:'focus',repair:'repair',examples:'examples',conduct:'conduct',improve:'kaizen',evolve:'kaizen',board:'team',dispatch:'team','branch-packet':'team','branch-review':'team'})[action]||'development'
  group(guide,'dev '+action+'|'+label+'.|'+guide+' '+(action==='focus'?'bug diagnosis traceback locate file root cause':action==='repair'?'patch fix regression':action==='improve'?'continuous improvement recovery kaizen':''))
}
const byName=new Map(records.map(row=>[row.name,row]))
const item=({name,usage,purpose,guide})=>({name,usage,purpose,guide})
const words=s=>s.toLowerCase().match(/[a-z0-9]+/g)||[]
const ignore=new Set('the and with my a an please to for on fmp how can i do what is this in of from it by help me'.split(' '))
export function search(input=''){
  const q=input.trim().toLowerCase().replace(/^fmp\s+/,'')
  if(!q)return records.map(item)
  const terms=[...new Set(words(q).filter(w=>!ignore.has(w)))].slice(0,24)
  if(!terms.length)return []
  const score=row=>{
    if(row.name===q)return 1000
    const keys=words(row.keys+' '+row.purpose+' '+row.name)
    const values=terms.map(t=>words(row.name).includes(t)?5:keys.includes(t)?3:keys.some(k=>t.length>=3&&k.startsWith(t))?1:0)
    return values.every(Boolean)?values.reduce((x,y)=>x+y,0):0
  }
  return records.map(row=>[row,score(row)]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).map(([row])=>item(row))
}
const patterns=[
  ['find',/\b(?:critique|evaluate|assess|review|explain|inspect|think (?:of|about)|feedback|opinion|thoughts (?:on|about))\b.{0,50}\b(?:skill|fmp|first (?:move|motion) protocol)\b|\b(?:available commands|what can fmp do|capabilities)\b/],
  ['pending',/\b(?:what(?: s| is)? next|what(?: s| is)? left|unfinished|pending|remaining step|next step)\b/],
  ['resume',/\b(?:resume|pick up where|continue (?:the |my |our )?(?:project|work|chat|session)|left off|last checkpoint)\b/],
  ['exchange',/\b(?:handoff|receipt|hand over|another agent|between agents|stale approval)\b/],
  ['check-runs',/\b(?:paired runs?|run (?:ids?|versions?)|stale runs?|mismatched versions?)\b/],
  ['onboard',/\b(?:headers?|column names?|map columns|column mapping)\b/],
  ['scratch-that',/\b(?:scratch that|invoices?|purchase orders?|protected fees?|document revisions?)\b/],
  ['reconcile',/\b(?:reconcile|compare|match|check)\b.{0,64}\b(?:csvs?|rows?|spreadsheet|returns?)\b|\bexpected and (?:actual|returned)\b/],
  ['roll-call',/\b(?:roll call|missing items?|missing jobs?|skipped|duplicates?|batch coverage|missing records?)\b/],
  ['files',/\bcsv (?:file ?names?|extensions?)\b/],
  ['shop',/\b(?:job shop|multi stage|makespan|production schedule)\b/],
  ['shift',/\b(?:shift|machine schedule)\b/],
  ['ready',/\b(?:queue|prerequisites?|exclusive resources?)\b/],
  ['resolve',/\b(?:protected prices?|integer prices?|frame sampling|sample frames|file suffix)\b/],
  ['dev focus',/\b(?:traceback|stack trace|root cause|locate (?:the )?(?:bug|fault)|which file|find (?:the )?(?:bug|fault))\b/],
  ['dev repair',/\b(?:patch|bug fix|repair|fix (?:(?:the|a|this|that|my|our|these) )?(?:bugs?|regression|python))\b/],
  ['dev examples',/\bacceptance examples?\b/],
  ['dev improve',/\b(?:kaizen|repair series|repeated repairs|continuous improvement)\b/],
  ['team',/\b(?:workers?|sub ?agents?|agent team|multi agent|parallel agents?|(?:two|three|four|several|multiple|[2-9]) agents)\b/],
  ['dev status',/\b(?:development status|coding progress|code review|(?:review|inspect|audit|look over) (?:(?:the|this|my|our|that) )?(?:code|changes?|diff|pull request)|implementation plan|test driven)\b/],
  ['current status',/\b(?:check for updates|watch list|version watch|upstream version)\b/],
  ['gains',/\b(?:benchmark|matched trials?|paired results?|speedup)\b/],
  ['discover',/\b(?:learn|infer|discover)\b.{0,60}\b(?:examples?|method|transformation)\b/],
  ['list',/\b(?:lessons?|remembered corrections?)\b/],
  ['originality',/\b(?:originality|repeated layout|too similar|creative overlap)\b/],
  ['studio',/\b(?:review|validate|verify|inspect|check)\b.{0,55}\b(?:render|animation|frames|video|studio plan|motion)\b/],
  ['scan',/\b(?:scan|map|explore|inspect|understand)\b.{0,40}\b(?:repo|repository|project|codebase)\b/]
]
const anyTopic=new RegExp(patterns.map(([,re])=>re.source).join('|'))
export function suggest(input){
  if(!input||skipEntry(input.replace(/\s+/g,' ')))return {advisory:true,authorized:false,choice:null,options:[],next:'Use fmp find or follow the normal workflow.'}
  const text=words(input.slice(0,8192)).join(' ')
  // A repeated fee on one invoice is a document check. Preserve unrelated batch requests.
  const batchText=/\b(?:one|this|the|that|an?) invoice\b/.test(text)
    ?text.replace(/\bduplicate (?:fees?|charges?|line items?)\b/g,' '):text
  const names=[]
  if(anyTopic.test(text))for(const [name,re] of patterns){
    if(re.test(name==='roll-call'?batchText:text))names.push(name)
  }
  if(creativeTokens(text))names.push('inspire')
  // Product copy can describe a next step. A separate request for pending work still wins a choice.
  const product=names.includes('inspire')&&/\b(?:creative brief|animation concepts?|launch page)\b/.test(text)&&/\b(?:turns?|into|get|extracts?|returns?)\b.{0,42}\bnext step\b/.test(text)&&
      !/\b(?:what(?: s| is)? next|what(?: s| is)? left|unfinished|pending|remaining step)\b/.test(text)&&text.split('next step').length===2
  const matches=names.filter(key=>!(key==='pending'&&product)&&!(key==='inspire'&&names.some(n=>['studio','originality'].includes(n)))&&
    !(key==='reconcile'&&names.some(n=>['files','onboard'].includes(n)))).map(key=>item(byName.get(key)))
  // Only exempt an explicit prohibition on changing tests, after a positive repair request.
  const limited=names.includes('dev repair')?text.replace(/\b(?:don t|do not) (?:touch|edit|modify|change) (?:the )?tests?\b/g,' '):text
  const caution=/\b(?:don t|do not|never|avoid|without|except|not)\b/.test(limited)
  const choice=matches.length===1&&!caution?matches[0]:null
  return {advisory:true,authorized:false,choice,options:choice?[]:matches.slice(0,4),
    next:choice?'Read the suggested guide and check inputs and permissions.':matches.length?'Confirm scope before choosing a guide.':'Use fmp find or follow the normal workflow.'}
}
export function hint(decision){
  if(decision.inspiration)return decision.inspiration.cue
  const {choice,options}=decision
  if(choice)return 'FMP suggestion only — '+choice.usage+' · '+choice.guide+'. Check scope and permission.'
  if(options.length)return 'FMP possible topics — '+options.map(o=>o.name).join(', ')+'. Confirm the intended task first.'
  return ''
}
const guidance={
  suggest:'Provide a short sanitized task on standard input. Use fmp suggest --short for a one-line local route. For optional matching, fmp suggest --skills takes JSON with task and skills (approved capability labels) on stdin. Match indices start at zero.',
  status:'Use fmp status JOB with the ID returned by fmp research. For current work use fmp resume, or fmp dev status for coding.',
  resume:'Run fmp resume from the intended project. Check the local workspace and record format.',
  reconcile:'Supply expected and returned CSV files or a batch JSON object. For different headers see fmp help onboard.',
  'check-runs':'Supply an array of four-string rows, one per paired job. Check both run IDs and both versions.',
  review:'Provide a lesson evidence file. For a code review see fmp help dev review.',
  'dev conduct':'Use fmp help dev conduct. Check the approved inputs and review settings before continuing.',
  'dev focus':'Supply an approved Python source packet on stdin. See fmp help dev focus.',
  'dev repair':'Use the current approved source packet on stdin. See fmp help dev repair.',
  checkpoint:'Re-read fmp resume and confirm the latest revision before saving.'
}
export function nextStep(cmd,arg){
  const name=byName.has(cmd+' '+arg)?cmd+' '+arg:cmd
  if(Object.hasOwn(guidance,name))return guidance[name]
  const row=byName.get(name)
  return row?'Check the inputs for '+row.usage+'. See fmp help '+row.name+' and '+row.guide+'.':'Use fmp find to list capabilities or fmp help for usage.'
}
export function directory(args,asHelp=false){
  const json=args.includes('--json')
  const query=args.filter(x=>x!=='--json').join(' ').trim()
  if (asHelp&&['glossary','activation'].includes(query)){
    return query==='activation'?'Installed means available. Active means the host loaded FMP for this task or you invoked it directly. Only current user authority and host permissions permit an action. See references/activation.md.':
      'Checkpoint = saved progress. Revision = record version. Receipt = evidence of a check. Scope = approved task boundaries. Profile = model and environment. Gate = required check. See references/entry.md.'
  }
  const rows=search(query)
  const exact=asHelp&&byName.get(query.toLowerCase())
  if(exact)return [exact.usage,exact.purpose,'Guide · '+exact.guide,guidance[exact.name]||'Read the guide for input requirements before use.'].join('\n')
  if(!rows.length)process.exitCode=2
  if(json)return JSON.stringify(rows,null,2)
  return rows.length?rows.map(r=>r.usage+'  —  '+r.purpose+'  ['+r.guide+']').join('\n'):'No matching capability. Try a shorter keyword or fmp find.'
}
