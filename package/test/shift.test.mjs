import {contracts} from './contracts.mjs'
import {readFileSync} from 'node:fs'
import {shift, verifyShift, schedule} from '../skills/fmp/scripts/shift.mjs'
import {handoffGate, checkShift} from '../skills/fmp/scripts/engine.mjs'
const read=n=>JSON.parse(readFileSync(new URL('../examples/shift/'+n+'.json',import.meta.url)))
const plans=read('cases'),ref=read('reference')
contracts(2,{
 shift,verifyShift,plan:key=>plans[key],reference:()=>ref,
 gate:a=>handoffGate(...a),check:({task,answer})=>checkShift(task,answer),
 incomplete:task=>schedule(task,1),unspecified:q=>shift({...q,proposal:undefined})
},{cli:['shift'],verify:['shift','--verify']})
