import {contracts} from './contracts.mjs'
import {focus} from '../skills/fmp/scripts/dev-focus.mjs'
const data={task:'review',issue:'order_total ignores protected lines',sources:[{file:'src/other.py',source:'pass'},{file:'src/orders.py',source:'def order_total(items):\n    raise Exception("never run")'}]}
const prior=focus(data)

contracts(34,[
 "find definitions and return no authority",
 ...['task','issue','unrelated','candidate','authority'].map(x=>'hold changed '+x),
 "deny duplicates, absolute names, test directories and extra fields"
],{fixture:()=>({data,prior}),focus,verify:q=>focus(q,true)})
