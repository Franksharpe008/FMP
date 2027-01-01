import {contracts} from './contracts.mjs'
import {createLive} from '../skills/fmp/scripts/live.mjs'
import {cycleBatch} from '../skills/fmp/scripts/cycle.mjs'

const worker=()=>{
 const accept=createLive()
 return q=>JSON.parse(accept(JSON.stringify(q)))
}
contracts(35,[
 "exact snapshot, one change, same ID, reorder, removal and audit",
 "stale branches, cross-worker revisions and broken batches do not commit",
 "outstanding review stays open across reuse, unchanged work receives a full periodic check",
 "changed constraints, candidate, goal and exceptions invalidate protected corrections",
 "sparse replacements keep unresolved rows, force a full audit and rollback failed edits"
],()=>({live:worker(),other:q=>worker()(q),cycleBatch}))
