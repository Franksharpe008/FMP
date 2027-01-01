// First Motion Protocol · Frank Sharpe · MIT
// Host bridge for two audited OpenCode v2 plugin modules. No real sessions.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [left,right,questions]=process.argv.slice(2)
if(!left||!right||!questions)throw Error('Expected the FMP skill, trusted Superpowers checkout, and case file')
const cases=JSON.parse(readFileSync(questions,'utf8'))
async function capture(path) {
  const {default:plugin}=await import(pathToFileURL(resolve(path)).href)
  const hooks=new Map()
  await plugin.setup({
    skill:{transform:apply=>apply({add(){}})},
    session:{get:async({sessionID})=>({id:sessionID}),hook:(name,handler)=>hooks.set(name,handler)}
  })
  assert(hooks.has('context'))
  const texts={}
  for(const {id,request} of cases){
    const event={sessionID:'bench-'+id,messages:[{role:'user',content:[{type:'text',text:request}]}]}
    await hooks.get('context')(event)
    const messages=structuredClone(event.messages)
    await hooks.get('context')(event)
    assert.deepEqual(event.messages,messages,'a second invocation changed the same input')
    assert.equal(messages.length,1)
    const parts=messages[0].content
    assert.equal(parts.at(-1).text,request)
    assert(parts.length<=2)
    texts[id]=parts.length===2?parts[0].text:''
  }
  return texts
}
const fmp=await capture(resolve(left,'scripts/opencode-entry.mjs'))
const peer=await capture(resolve(right,'.opencode/plugins/superpowers.js'))
process.stdout.write(JSON.stringify({fmp,peer})+'\n')
