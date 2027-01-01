import {contracts} from './contracts.mjs'
import {ready,verifyBatch} from '../skills/fmp/scripts/ready.mjs'
import {execFileSync} from 'node:child_process'

contracts(39,[
 "honor constraints and verify coverage, collisions, prerequisites and order",
 "closed queue and invalid dependencies fail safely"
],{
 ready,verify:({queue,batch})=>verifyBatch(queue,batch),
 cli:q=>JSON.parse(execFileSync(process.execPath,['skills/fmp/scripts/fmp.mjs','ready'],{input:JSON.stringify(q)}))
})
