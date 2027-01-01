// First Motion Protocol · Frank Sharpe · MIT
// Only permit these read-only worker rules.
import {readFileSync} from 'node:fs'
import {advise} from './advisor.mjs'
const rules=new Map([['feedback',181],['role',182],['rank',183],['validate',184],['questions',185],['grade',186],['patterns',187],['diagnosis',188],['links',189],['symbols',190],['reading',191]])
const action=rules.get(process.argv[2])
if(!action)throw Error('Unknown worker policy')
process.stdout.write(JSON.stringify(advise(action,readFileSync(0,'utf8'),action===190?4194304:16384)))
