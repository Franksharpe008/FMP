import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {entry,recommend} from '../skills/fmp/scripts/task-entry.mjs'
import {annotate} from '../skills/fmp/scripts/opencode-entry.mjs'
import {creativeContext} from '../skills/fmp/scripts/creative.mjs'
const skill=new URL('../skills/fmp/',import.meta.url)
const review='What do you think of my creation FMP skill?'
const rows=[
 [review,'find'],['Fix this bug in my code','dev repair'],['Review this code for bugs','dev status'],
 ['Build me a landing page for my bakery','inspire · interface'],['Write a poem about the sea','inspire · writing'],
 ['Fix the bug, don’t touch tests','dev repair'],['Check this invoice for a duplicate fee','scratch-that'],
 ['Check this invoice for duplicate charges and missing records','choices'],['Check for duplicate invoices','choices'],
 ['Review this animation','studio'],['Create a poster and check my invoice','choices'],
 ['No need for FMP. Write a poem',''],['Do not fix that bug',''],['No new calls. What did FMP do on the poster?',''],
 ['Did you use FMP for that animation?',''],['Can I install this music app?',''],['Thanks','']
]
test('natural entry decisions, explicit opt-outs, multi-intent and follow-up boundaries',()=>{
  for(const [text,expect] of rows){
    const got=entry(text)
    if(expect)assert.ok(got.startsWith('FMP entry · '+expect),text+' / '+got)
    else assert.equal(got,'',text)
    assert.equal(recommend(text).authorized,false)
    const parts=[{type:'text',text}]
    const event={messages:[{role:'user',content:parts}]}
    annotate(event);annotate(event)
    assert.deepEqual(parts.map(x=>x.text),got?[got,text]:[text])
    if(expect.startsWith('inspire'))assert.ok(got.includes(creativeContext(text))&&creativeContext(text).length>0)
  }
})
test('agent gets a review path, sandbox limits and a short core index',()=>{
  const md=readFileSync(new URL('SKILL.md',skill),'utf8')
  assert.match(md,/Review FMP itself.*references\/entry.md/)
  assert.match(md,/sandbox/i)
  assert.match(md,/Blood is/)
  assert.match(md,/Core.*continuity\.md.*evidence\.md.*activation\.md/)
  assert.match(entry(review),/capabilities.md.*entry.md/)
  assert.match(entry('Review this code for bugs'),/review/i)
})
test('one-line local routing result does not imply host delivery or leak private text',()=>{
  const cli=fileURLToPath(new URL('scripts/fmp.mjs',skill))
  function call(args,input){
    const r=spawnSync(process.execPath,[cli,...args],{input,encoding:'utf8'})
    assert.equal(r.status,0,r.stderr)
    return r.stdout.trim()
  }
  for(const [q,name] of [[review,'find'],['Make an animation','motion'],['No need for FMP. Write a poem','skipped'],['Do not fix this bug','held'],['Thanks','no match'],['Write a poem and check invoices','choices']]){
    const input=q+' private-token-832'
    const text=call(['suggest','--short'],input)
    assert.equal(text.split('\n').length,1)
    assert.ok(text.includes(name)&&!text.includes('832'),text)
    assert.match(text,/local/i)
    assert.deepEqual(JSON.parse(call(['suggest'],input)),recommend(input))
  }
})
test('a separate check after a creative request preserves both choices and permissions',()=>{
 for (const q of ['Give me a poster and check the invoices.','I need an illustration and a check for missing records.','I want a headline and then verify the invoice.']){
  const decision=recommend(q)
  assert.ok(!decision.choice&&decision.options.some(x=>x.name==='inspire')&&decision.options.length===2,q)
  assert.ok(entry(q).startsWith('FMP entry · choices'))
  assert.equal(decision.authorized,false)
 }
 for(const q of ['Give me a review of this poster','Will my poster print?', 'No need for FMP. Give me a poster and check the invoices.'])assert.equal(entry(q),'')
})
