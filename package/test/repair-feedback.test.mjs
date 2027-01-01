import {repairs,roleCases} from './repair-api.mjs'
import {evolve,compareTrial} from '../skills/fmp/scripts/dev-evolve.mjs'
import {adapt} from '../skills/fmp/scripts/dev-cycle.mjs'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'
repairs(46)
roleCases(63,{
 files:{'item.py':'class Asset: pass\nclass Item(Asset): pass\n','viewer.py':'def _render_Asset(x):\n    return x+1\n\n'},
 script:'actors.py',
 baseline:'import viewer; assert viewer._render_Asset(1)==2',
 target:'import viewer; assert viewer._render_Asset(4)==8, "mismatch"'
},{evolve,adapt,compareTrial,stamp})
