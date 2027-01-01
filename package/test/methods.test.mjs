// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {readFileSync} from 'node:fs'
import make from '../skills/fmp/scripts/methods.cjs'
import {digest,stableJSON} from '../skills/fmp/scripts/engine.mjs'
const {examples,holdout}=JSON.parse(readFileSync(new URL('../examples/discovery/labels.json',import.meta.url)))
const page=make(JSON.stringify)
const cli=make(x=>digest(stableJSON(x)))
const search=([rows,blocked,prior])=>cli.search(rows,new Set(blocked),prior,Infinity)
contracts(67,[
 "browser and CLI derive the same method without showing it the reserved labels",
 "an exact prior method is tried once and still faces new constraints",
 "an already correct input needs no operations and ambiguous evidence is visible"
],{
 labels:()=>[examples,holdout],page:a=>page.propose(...a),cli:a=>cli.propose(...a),
 search,absent:a=>search(a).program===undefined,transform:a=>page.transform(...a)
})
