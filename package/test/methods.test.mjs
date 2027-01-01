// First Motion Protocol · Frank Sharpe · MIT
import {contracts,example} from './contracts.mjs'
import make from '../skills/fmp/scripts/methods.cjs'
import {digest,stableJSON} from '../skills/fmp/scripts/engine.mjs'
const {examples,holdout}=example('discovery/labels')
const page=make(JSON.stringify)
const cli=make(x=>digest(stableJSON(x)))
const search=([rows,blocked,prior])=>cli.search(rows,new Set(blocked),prior,Infinity)
contracts(67,{
 labels:()=>[examples,holdout],page:a=>page.propose(...a),cli:a=>cli.propose(...a),
 search,absent:a=>search(a).program===undefined,transform:a=>page.transform(...a)
})
