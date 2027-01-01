import {contracts} from './contracts.mjs'
import {resolveWork} from '../skills/fmp/scripts/resolve.mjs'
import {createRates} from '../skills/fmp/scripts/rates.mjs'
let apply,book,first
contracts(4,{
 open:q=>{apply=createRates();book=q.open[0];return first=apply(q)},
 review:q=>apply(q),
 mutate:n=>{book.terms.rows[0][2]=n;return first.results[0].prices[0]=n},
 resolveWork
},{})
