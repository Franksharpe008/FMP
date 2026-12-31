import {test} from 'node:test'
import assert from 'node:assert/strict'
import connector,{sessionStart} from '../skills/fmp/scripts/team-host.mjs'
test('coordinator hook reaches each event once and does not redirect a child',async()=>{
 const hooks={},skills=[]
 const ctx={skill:{transform:fn=>fn({add:s=>skills.push(s)})},session:{
  get:async({sessionID:id})=>id==='missing'?null:{id,parentID:id==='worker'?'parent':null},
  hook:(name,run)=>{hooks[name]=run}
 }}
 await connector.setup(ctx)
 assert.equal(skills[0].id,'fmp-team')
 for(const phase of ['context','generate','compaction']){
  for(const id of ['controller','worker','missing']){
   const event={sessionID:id,messages:[{role:'user',content:[{type:'text',text:'Fix one thing'}]}]}
   await hooks[phase](event);await hooks[phase](event)
   assert.equal(event.messages[0].content.length,id==='controller'?2:1)
  }
 }
 assert.equal(sessionStart().hookSpecificOutput.hookEventName,'SessionStart')
})
