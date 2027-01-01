import {contracts} from './contracts.mjs'
import * as shop from '../skills/fmp/scripts/shop.mjs'
contracts(1,[
 "multi-stage shop finds a verifiable tight lower bound",
 "a feasible incumbent survives a tie unchanged",
 "strict improvement on avoidable idle time",
 "no silently ignored constraints or malformed job entries",
 "reject conflicts and missing measurements in a submitted plan",
 "current request alone determines the recheck",
 "ordered zero-duration milestones are checked, including machine occupancy",
 "clean CLI receiver rejects stale work",
 "a new duration invalidates the old starts, new starts work and carry no permissions",
 "stop on changed machine order, missing trust context or partially executed orders",
 "even equal finish times require current evidence",
 "a milestone becoming work preserves original machine order",
 "revision CLI rechecks changed work in a fresh process and denies tampered evidence",
 "review keeps a strong alternative on ties and shows completion times for each choice",
 "review does not conceal an invalid alternative or assume a missing plan",
 "the CLI receiver detects a changed alternative"
],shop,{cli:['shop'],check:['shop','--verify'],revise:['shop','--revise'],recheck:['shop','--verify-revision'],review:['shop','--review'],checkReview:['shop','--verify-review']})
