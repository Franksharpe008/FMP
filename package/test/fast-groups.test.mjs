// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {groupSession} from './group-session.mjs'
contracts(19,[
 "Pipelined checks reject new file during a live group",
 "Pipelined checks reject same-revision approval during a live group",
 "Pipelined checks reject replaced file during a live group",
 "Pipelined checks reject stop during a live group"
],groupSession('fast'))
contracts(58,[
 "Session review checks current replacement even immediately after green",
 "Session review checks current mode even immediately after green",
 "Session review checks current symlink even immediately after green",
 "A group can hand off to a single approved check without reusing a process"
],groupSession('fast'))
