// First Motion Protocol · Frank Sharpe · MIT
import {contracts,readJSON,packagePath} from './contracts.mjs'
import {resolveWork} from '../skills/fmp/scripts/resolve.mjs'
import {isDeepStrictEqual} from 'node:util'
const path='examples/resolve/review.json'
const sample=readJSON(packagePath(path))
contracts(5,{
 sample:()=>sample,resolveWork,probe:before=>({result:resolveWork(sample),untouched:isDeepStrictEqual(before,sample)})
},{stdin:['resolve'],file:['resolve',path]})
