import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {entry,recommend,withSkills} from '../skills/fmp/scripts/task-entry.mjs'
import {inspire} from '../skills/fmp/scripts/creative.mjs'
import {assessBatch} from '../skills/fmp/scripts/readiness.mjs'
const brief='Build an interactive 3D animation. Play a sound effect at the turn. Leave existing projects untouched.'
const skills=['Web Audio','Three.js','editorial']
const run=(name,args,input,ok=true)=>{
 const p=fileURLToPath(new URL('../skills/fmp/scripts/'+name+'.mjs',import.meta.url))
 const r=spawnSync(process.execPath,[p,...args],{input,encoding:'utf8',env:{PATH:process.env.PATH}})
 assert.equal(r.status===0,ok,r.stderr)
 return r.stdout.trim()
}
test('a file boundary does not freeze a new design or weaken a design lock',()=>{
 const p=inspire(brief)
 assert.equal(p.directions.length,3)
 assert.equal(p.practices.length,3)
 assert.deepEqual(p.specialties,['3D motion','sound design'])
 assert.equal(inspire('Make a poster. Leave the layout untouched. Leave existing projects untouched.').scope,'preserve')
 assert.equal(inspire('Fix only the typo in this logo.').scope,'preserve')
 assert.deepEqual(inspire('Create a silent 3D animation with sound off').specialties,['3D motion'])
})
test('original requests use one plan and a follow-up cannot refresh its evidence',()=>{
 const q=brief+' sample-785129-private'
 const r=recommend(q),p=inspire(q)
 assert.deepEqual(r.inspiration.directions,p.directions)
 assert.ok(entry(q).includes(p.directions[2].challenge))
 assert.ok(!JSON.stringify(r).includes('785129'))
 assert.equal(entry('Before I mentioned FMP, did you use it? Point to a sound or visual.'),'')
 assert.equal(entry('No new calls. Describe the animation.'),'')
 assert.equal(entry('No FMP. '+brief),'')
 assert.equal(entry('What is next? Design a poster.' ).includes('choices'),true)
 assert.equal(recommend('Draft a creative brief for a launch page that turns ideas into one next step.').choice.name,'inspire')
})
test('prompt submission is bounded and read only',()=>{
 const call=x=>JSON.parse(run('prompt-entry',[],x))
 const event={hook_event_name:'UserPromptSubmit',prompt:brief}
 assert.deepEqual(call(JSON.stringify(event)),{hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext:entry(brief)}})
 for(const x of ['null','{','{"prompt":"poster","prompt":"other"}',JSON.stringify({...event,hook_event_name:'PreToolUse'}),JSON.stringify({...event,prompt:'x'.repeat(33000)})])assert.deepEqual(call(x),{})
})
test('skill coordination gives reasons, avoids false certainty and never spawns',()=>{
 for(const list of [skills,skills.toReversed()]){
   const r=withSkills(brief,list)
   assert.deepEqual(r.matches.map(m=>list[m.indices[0]]),['Three.js','Web Audio'])
   assert.ok(r.inspiration.complements.every(c=>c.why))
   assert.equal(r.coordination.mode,'solo')
   assert.equal(r.coordination.permission,false)
 }
 const result=withSkills(brief,['3D','WebGL','disabled Web Audio'])
 assert.deepEqual(result.matches.map(x=>x.status),['compare','unmatched'])
 assert.equal(withSkills('Skip FMP. '+brief,skills).coordination.mode,'hold')
})
const task=(id,resource,requires=[])=>({id,state:'open',requires,resource})
const team={queue:[task('a','logo'),task('b','poster')],slots:2,overlapMs:2000,overheadMs:120}
const decide=x=>withSkills('Make two posters',skills,{...team,...x}).coordination
test('keep shared files, dependencies, short tasks and workers with one owner',()=>{
 const result=decide({})
 assert.equal(result.permission,false)
 assert.equal(result.mode,'consider-parallel')
 for(const x of [{worker:true},{slots:1},{overheadMs:2000},{queue:[task('a','same'),task('b','same')]},{queue:[task('a','x'),task('b','y',['a'])]},{queue:[task('a','x'),task('b')]}])assert.equal(decide(x).mode,'solo')
 assert.throws(()=>decide({queue:[task('a','x',['a'])]}))
})
test('Blood checks the current handoff before a parallel proposal',()=>{
 const work={artifact:'scene',run:'demo',version:'2'}
 const item={work,proof:{...work,version:'1',checks:{render:true},author:'designer',by:'reviewer',expires:20},id:'board',needs:[],tests:['render'],human:false}
 const current={protocol:'fmp/readiness/1',batch:'trial',revision:1,now:10,items:[item]}
 const receipt=assessBatch(current)
 assert.equal(decide({evidence:{current,receipt}}).mode,'hold')
 item.proof.version='2'
 assert.throws(()=>decide({evidence:{current,receipt}}))
 assert.equal(decide({evidence:{current,receipt:assessBatch(current)}}).mode,'consider-parallel')
 item.human=true
 assert.equal(decide({evidence:{current,receipt:assessBatch(current)}}).mode,'review')
})
test('local bridge, skill and text hosts agree without returning supplied skill labels',()=>{
 const input={task:brief,skills:[...skills,'private-888']}
 const cli=JSON.parse(run('fmp',['suggest','--skills'],JSON.stringify(input)))
 assert.equal(cli.inspiration.cue,run('fmp',['prompt'],brief))
 assert.ok(!JSON.stringify(cli).includes('888'))
 const wire=[{id:1,method:'initialize',params:{protocolVersion:'2025-06-18'}},{method:'notifications/initialized'},{id:2,method:'tools/call',params:{name:'fmp_suggest',arguments:input}}].map(x=>JSON.stringify({jsonrpc:'2.0',...x})).join('\n')+'\n'
 const reply=JSON.parse(run('fmp',['bridge'],wire).split('\n').at(-1))
 assert.deepEqual(JSON.parse(reply.result.content[0].text),cli)
 run('fmp',['suggest','--skills'],JSON.stringify({...input,extras:true}),false)
})
