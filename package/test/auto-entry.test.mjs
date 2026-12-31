import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import oc,{annotate} from '../skills/fmp/scripts/opencode-entry.mjs'
import {entry} from '../skills/fmp/scripts/task-entry.mjs'
const agy=fileURLToPath(new URL('../skills/fmp/scripts/antigravity-entry.mjs',import.meta.url))
const brief='I want a one-page creative brief for a launch page. The deliverable is a single brief.md file in a new temporary folder. Leave my existing projects untouched.'
const motion='I want three playful animation concepts for a birthday product launch. Each gets five seconds. Concepts in chat only, no rendering yet.'
const gravity=(text,num=0,other={})=>{
 const r=spawnSync(process.execPath,[agy],{input:JSON.stringify({hookEventName:'PreInvocation',lastUserInput:text,invocationNum:num,...other}),env:{PATH:process.env.PATH},encoding:'utf8'})
 assert.equal(r.status,0,r.stderr)
 return JSON.parse(r.stdout)
}
test('both original misses trigger real inspiration checks with a verification cue',()=>{
 for(const q of [brief,motion]){
   const value=entry(q+' hidden-phrase-393')
   assert.match(value,/FMP entry .*inspire/)
   assert.match(value,/Check|Inspect|Read|Test|Review|Verify|Audition/i)
   assert.ok(!value.includes('393')&&value.length<680)
   assert.equal(gravity(q).injectSteps[0].systemMessage.systemMessage,entry(q))
 }
})
test('Antigravity initial invocation only, no access to transcript or task paths',()=>{
 assert.deepEqual(gravity(motion,1),{})
 assert.deepEqual(gravity(motion,0,{hookEventName:'PreToolUse'}),{})
 assert.deepEqual(gravity(''),{})
 assert.deepEqual(gravity(motion,0,{transcriptPath:'/missing'}),gravity(motion))
})
test('OpenCode attaches once to the current user input and preserves all other parts',async()=>{
 const hooks=new Map()
 await oc.setup({session:{hook:(n,h)=>{hooks.set(n,h)}}})
 const user={role:'user',content:[{type:'text',text:'previous question'}]}
 const actual={type:'text',text:brief}
 const prior={type:'text',text:'some other plugin guidance'}
 const event={messages:[user,{role:'assistant',content:[]},{role:'user',content:[prior,actual]}]}
 const fn=hooks.get('context')
 await fn(event);await fn(event)
 assert.equal(event.messages.length,3)
 assert.equal(user.content.length,1)
 assert.deepEqual(event.messages.at(-1).content.slice(-2),[prior,actual])
 assert.equal(event.messages.at(-1).content.length,3)
 assert.equal(event.messages.at(-1).content[0].text,entry(brief))
})
test('abstain on unrelated or opt-out prompts and no duplicate hidden work',()=>{
 for(const q of ['Thanks','What is 4 + 2?','Do not use FMP. Create a music poster.','skip FMP and design a logo','What did FMP do on the previous task?',''])assert.equal(entry(q),'',q)
 const e={messages:[{role:'user',content:[{type:'file',url:'test.txt'}]}]}
 annotate(e);assert.equal(e.messages[0].content.length,1)
 assert.doesNotThrow(()=>annotate({messages:[]}))
 assert.doesNotThrow(()=>annotate({}))
})
test('independent routes, preserved constraints and no automatic execution',()=>{
 assert.match(entry('Check my animation'),/studio/)
 assert.match(entry('Find the root cause of this exception'),/dev focus/)
 assert.match(entry('Check the invoices'),/scratch-that/)
 assert.match(entry('Make a poster and check invoices'),/choices/i)
 assert.match(entry('Fix only the typo in this logo. Keep the same design.'),/preserve/i)
 assert.equal(entry('x'.repeat(33000)),'')
 assert.ok(!entry('Design a poster about this sample xyz_private_key_here').includes('xyz_private_key_here'))
})
test('standalone host guidance points at the offline list and applies to short requests',()=>{
 const skill=readFileSync(new URL('../skills/fmp/SKILL.md',import.meta.url),'utf8')
 assert.match(skill,/brainstorming/i)
 assert.match(skill,/short/i)
 assert.match(skill,/capabilities\.md/)
})
