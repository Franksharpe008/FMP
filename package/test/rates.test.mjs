import {contracts} from './contracts.mjs'
import {resolveWork} from '../skills/fmp/scripts/resolve.mjs'
import {createRates} from '../skills/fmp/scripts/rates.mjs'
let apply,book,first
contracts(4,[
 "caller changes cannot mutate an open book or its answers",
 "review errors do not consume a revision or permit accidental term changes",
 "public in-process price API matches the older independent checker on unseen edits",
 "bad IDs, input schema, amounts and duplicate prices are rejected"
],{
 open:q=>{apply=createRates();book=q.open[0];return first=apply(q)},
 review:q=>apply(q),
 mutate:n=>{book.terms.rows[0][2]=n;return first.results[0].prices[0]=n},
 resolveWork
},{})
