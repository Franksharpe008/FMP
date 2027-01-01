import {contracts} from './contracts.mjs'
import {evolve,compareTrial} from '../skills/fmp/scripts/dev-evolve.mjs'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'

contracts(33,[
 "landmark rises after verified outcomes, speed follows perfection",
 "switch tactics immediately but retain the incumbent",
 "no duplicate case, hidden feedback or wrong scope",
 "candidate must beat last verified version on new data",
 ...['missing','corrupt','duplicate','model','stale','time','version','fresh','no-holdout'].map(x=>'stop invalid comparison '+x)
],{evolve,compareTrial,stamp})
