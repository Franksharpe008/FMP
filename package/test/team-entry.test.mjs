// Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import connector,{sessionStart} from '../skills/fmp/scripts/team-host.mjs'
contracts(61,['coordinator hook reaches each event once and does not redirect a child'],()=>{
 const hooks={},skills=[]
 const ctx={skill:{transform:fn=>fn({add:s=>skills.push(s)})},session:{
  get:async({sessionID:id})=>id==='missing'?null:{id,parentID:id==='worker'?'parent':null},
  hook:(name,run)=>{hooks[name]=run}
 }}
 let event
 return {
  setup:async()=>{await connector.setup(ctx);return skills[0].id},
  event:value=>{event=value;return true},
  hook:async phase=>{await hooks[phase](event);return event.messages[0].content.length},
  start:()=>sessionStart()
 }
})
