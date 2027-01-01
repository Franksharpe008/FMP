// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {groupSession} from './group-session.mjs'
contracts(16,[
 "An opt-in group rejects unexpected jobs and stores each actual result once",
 "Failed check in a valid group never becomes an approval",
 "Overlapping checks discard outdated evidence after a concurrent stop",
 "Overlapping checks discard outdated evidence after a concurrent file",
 "Overlapping checks discard outdated evidence after a concurrent commit"
],groupSession('normal'))
