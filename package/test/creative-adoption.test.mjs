// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {runCLI} from './contracts.mjs'
import {entry,recommend,withSkills} from '../skills/fmp/scripts/task-entry.mjs'
import {inspire} from '../skills/fmp/scripts/creative.mjs'
import {assessBatch} from '../skills/fmp/scripts/readiness.mjs'
const cli=(args,input,promptEntry=false)=>runCLI(args,input,{env:{PATH:process.env.PATH},promptEntry})
contracts(10,{
 entry,recommend,inspire,assessBatch,skills:a=>withSkills(...a),
 missing:([q,s,t])=>{t.queue[1].resource=undefined;return withSkills(q,s,t)},
 submit:x=>cli([],x,true),suggest:x=>cli(['suggest','--skills'],x),
 prompt:x=>cli(['prompt'],x),bridge:x=>cli(['bridge'],x)
})
