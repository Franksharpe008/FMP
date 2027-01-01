// First Motion Protocol · Frank Sharpe · MIT
// Only permit these read-only worker rules.
import {readFileSync} from 'node:fs'
import {advise} from './advisor.mjs'
const rules=new Map([['feedback',181],['role',182],['rank',183],['validate',184],['questions',185],['grade',186],['patterns',187],['diagnosis',188],['links',189],['symbols',190],['reading',191],['context',192],['recurrence',193],['trace',194],['origin',195],['repair-modes',201],['repair-schema',202],['repair-plan',203],['repair-edit',204],['repair-review',205],['repair-votes',206],['repair-lines',207],['syntax',240],['replacement',241],['anchor',242],
  ['repair-discovery',301],['repair-reviewer',302],['predictions',303],['examples',304],['review-spans',305]])
const action=rules.get(process.argv[2])
if(!action)throw Error('Unknown worker policy')
process.stdout.write(JSON.stringify(advise(action,readFileSync(0,'utf8'),action===190||action===192||action===203||action===205||(action>=240&&action<=242)||action>=301?4194304:16384)))
