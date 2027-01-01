import {contracts} from './contracts.mjs'
import {prepare,check} from '../skills/fmp/scripts/dev-repair.mjs'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'

contracts(48,{
 prepare,check,stamp,
 observe:q=>({result:check(q),source:q.context.sources[2].source})
})
