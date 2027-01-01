// First Motion Protocol · Frank Sharpe · MIT
import {readFileSync} from 'node:fs'
import {advise} from './advisor.mjs'
const {action,capacity}=advise(340,process.argv[2]??'')
if(!action)throw Error('Unknown worker policy')
process.stdout.write(JSON.stringify(advise(action,readFileSync(0,'utf8'),capacity)))
