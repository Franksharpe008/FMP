import {contracts} from './contracts.mjs'
import {createLive} from '../skills/fmp/scripts/live.mjs'
import {cycleBatch} from '../skills/fmp/scripts/cycle.mjs'

const worker=()=>{
 const accept=createLive()
 return q=>JSON.parse(accept(JSON.stringify(q)))
}
contracts(35,()=>({live:worker(),other:q=>worker()(q),cycleBatch}))
