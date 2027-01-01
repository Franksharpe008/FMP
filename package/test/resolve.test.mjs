// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {resolveWork} from '../skills/fmp/scripts/resolve.mjs'
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
const path='examples/resolve/review.json'
const sample=JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'))
contracts(5,[
 "a repair keeps the correct parts and does not edit the proposal",
 "correct, partial, extra and unreadable answers are distinguishable",
 "unrecognized scopes and ambiguous references stop the check",
 "the current run and version must both match exactly",
 "direct and repaired outputs match independent labels on novel mixed records",
 "the packaged command accepts a document or stdin and rejects unsafe assumptions"
],{
 sample:()=>sample,resolveWork,probe:before=>({result:resolveWork(sample),untouched:isDeepStrictEqual(before,sample)})
},{stdin:['resolve'],file:['resolve',path]})
