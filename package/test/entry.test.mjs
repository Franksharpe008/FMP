import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync,readFileSync,existsSync,readdirSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {search,suggest} from '../skills/fmp/scripts/entry.mjs'
const root=resolve('skills/fmp'),cli=join(root,'scripts/fmp.mjs')
function setup(t){
  const cwd=mkdtempSync(join(tmpdir(),'fmp-entry-'))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  return (args,input='',expected=0)=>{
    const r=spawnSync(process.execPath,[cli,...args.split(' ')],{input,cwd,encoding:'utf8',env:{HOME:cwd,PATH:process.env.PATH,FMP_HOME:join(cwd,'local')}})
    assert.equal(r.status,expected,r.stderr)
    if(!args.startsWith('start'))assert.deepEqual(readdirSync(cwd),[])
    return r.stdout+r.stderr
  }
}
test('offline catalog covers all entries with real guides and local links',()=>{
  const rows=search(),catalog=readFileSync(join(root,'references/capabilities.md'),'utf8')
  assert.equal(new Set(rows.map(r=>r.name)).size,103)
  assert.equal(rows.filter(r=>r.name.startsWith('dev ')).length,32)
  for(const r of rows){
    assert.ok(catalog.includes(r.usage)&&catalog.includes(r.purpose),r.name)
    assert.ok(existsSync(join(root,r.guide)),r.guide)
    assert.equal(search(r.name)[0].name,r.name)
  }
  for(const file of ['SKILL.md','references/capabilities.md','references/entry.md','references/portable.md']){
    const text=readFileSync(join(root,file),'utf8')
    for(const [,link] of text.matchAll(/\]\(([^)]+)\)/g))assert.ok(existsSync(resolve(root,dirname(file),link)),link)
  }
})
test('read-only search covers creative, business, agent and code work',t=>{
  const run=setup(t)
  assert.deepEqual(JSON.parse(run('find --json')),search())
  for(const [q,n] of [['music','inspire'],['invoice','scratch-that'],['handoff','exchange'],['diagnosis','dev focus']])assert.ok(search(q).some(x=>x.name===n))
  assert.match(run('help activation'),/permissions/i)
  assert.match(run('help glossary'),/revision/i)
  assert.match(run('help dev repair'),/repair.md/)
  assert.match(run('find xxyyzzyy', '',2),/shorter/)
})
test('the research error preserves failure and explains the appropriate command',t=>{
  const run=setup(t)
  assert.match(run('status','',1),/research job ID.*\s+Next:.*resume.*dev status/)
  assert.match(run('unrecognized-private-data','',2),/Unknown command.*fmp find/)
})
test('router handles ambiguous and negative requests with no automatic action',t=>{
  const run=setup(t)
  for(const [q,target] of [['review the animation','studio'],['a poster for the brand','inspire'],['check CSV filenames','files'],['locate the bug','dev focus'],['resume my work','resume'],['review this skill','find'],['check invoice','scratch-that'],['compare CSV headers','onboard'],['check for updates','current status']])assert.equal(suggest(q).choice?.name,target,q)
  for(const q of ['do not check invoices','plan a poster and check invoices','hello',''])assert.equal(suggest(q).choice,null)
  const text='Review this animation private-value-549'
  const out=run('suggest',text)
  assert.ok(!out.includes('549')&&!JSON.parse(out).authorized)
  assert.match(run('prompt',text),/studio/)
  assert.match(run('suggest','x'.repeat(8193),1),/8192/)
})
test('normal entry preserves context and returns only advice',t=>{
  const r=JSON.parse(setup(t)('start','Check my animation'))
  assert.equal(r.recommendation.choice.name,'studio')
  assert.equal(r.recommendation.authorized,false)
  assert.ok(r.context.includes('studio'))
})
const packet=(id,method,params={})=>JSON.stringify({jsonrpc:'2.0',id,method,params})
const init=[packet(1,'initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'fixture',version:'1'}}),packet(undefined,'notifications/initialized')]
const invoke=(id,name,args)=>packet(id,'tools/call',{name,arguments:args})
const wire=(run,rows)=>run('bridge',rows.join('\n')+'\n').trim().split('\n').map(s=>JSON.parse(s))
test('portable client handshake and all advertised tools are read-only',t=>{
  const run=setup(t)
  assert.equal(JSON.parse(run('connect')).mcpServers.fmp.args[1],'bridge')
  const [start,list,find,route,blood,ping]=wire(run,[...init,packet(2,'tools/list'),invoke(3,'fmp_find',{query:'music'}),invoke(4,'fmp_suggest',{task:'Review animation'}),invoke(5,'fmp_check_runs',{rows:[['x','1','x','1'],['x','2','x','1']]}),packet(6,'ping')])
  assert.equal(start.result.protocolVersion,'2025-06-18')
  assert.equal(list.result.tools.length,3)
  assert.ok(list.result.tools.every(x=>x.annotations.readOnlyHint))
  const read=r=>JSON.parse(r.result.content[0].text)
  assert.equal(read(find)[0].name,'inspire')
  assert.equal(read(route).choice.name,'studio')
  assert.deepEqual(read(blood).stale,[false,true])
  assert.deepEqual(ping.result,{})
})
test('malformed, oversized, unknown and state-changing calls fail closed and the connection recovers',t=>{
  const [early,bad,huge,initReply,unknown,invalid,extra,dup,ok]=wire(setup(t),[packet(1,'tools/list'),'{',' '.repeat(1048577),...init,invoke(2,'checkpoint',{}),invoke(3,'fmp_check_runs',{rows:[['a']]}),invoke(4,'fmp_suggest',{task:'hi',path:'ignored'}),'{"id":1,"id":2}',packet(5,'ping')])
  for(const x of [early,bad,huge,unknown,dup])assert.ok(x.error)
  assert.ok(initReply.result&&invalid.result.isError&&extra.result.isError&&ok.result)
})
