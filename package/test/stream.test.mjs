// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {groupSession} from './group-session.mjs'
contracts(18,[
 "Streamed check refuses a concurrent permission change",
 "Streamed check refuses a concurrent replacement change",
 "Streamed check refuses a concurrent head change",
 "Streamed check refuses a concurrent same-revision approval change",
 "Streamed check refuses a concurrent symlink change"
],groupSession('stream'))
contracts(59,[
 "Retried task requires a real fix and a separately released authorized test",
 "Streamed worktree contents agree with Git and the ordinary reader"
],groupSession('stream'))
