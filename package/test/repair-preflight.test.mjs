import {contracts} from './contracts.mjs'
import {prepare,check} from '../skills/fmp/scripts/dev-repair.mjs'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'

contracts(48,[
  "complete scope at boundaries and explicit selection for larger jobs",
  "receipt matches the exact reconstructed bytes but never grants permission",
  "holds and incomplete responses",
  "approval expires on task",
  "approval expires on issue",
  "approval expires on outside",
  "approval expires on scope",
  "approval expires on permission",
  "approval expires on snapshot",
  "approval expires on file-list",
  "avoid broad, ambiguous or unauthorized replacements",
  "unique title, declaration and in-scope frame agree",
  "unrelated or ambiguous frame falls back to navigation",
  "a redundant line beside an effective change keeps only the real change"
],{
 prepare,check,stamp,
 observe:q=>({result:check(q),source:q.context.sources[2].source})
})
