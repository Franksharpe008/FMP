import {contracts,checked,runCLI} from './contracts.mjs'
import {ready,verifyBatch} from '../skills/fmp/scripts/ready.mjs'

contracts(39,{
 ready,verify:({queue,batch})=>verifyBatch(queue,batch),
 cli:q=>checked(runCLI(['ready'],JSON.stringify(q)))
})
