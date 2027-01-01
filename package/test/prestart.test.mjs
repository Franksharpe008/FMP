// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {groupSession} from './group-session.mjs'
contracts(17,[
 "Early start · An opt-in group rejects unexpected jobs and stores each actual result once",
 "Early start · Failed check in a valid group never becomes an approval",
 "Early start · Overlapping checks discard outdated evidence after a concurrent stop",
 "Early start · Overlapping checks discard outdated evidence after a concurrent file",
 "Early start · Overlapping checks discard outdated evidence after a concurrent commit"
],groupSession('prestart'))
