// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {resolveWork} from '../skills/fmp/scripts/resolve.mjs'
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
const path='examples/resolve/review.json'
const sample=JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'))
contracts(5,{
 sample:()=>sample,resolveWork,probe:before=>({result:resolveWork(sample),untouched:isDeepStrictEqual(before,sample)})
},{stdin:['resolve'],file:['resolve',path]})
