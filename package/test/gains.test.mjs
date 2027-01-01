import {contracts} from './contracts.mjs'
import {gains} from '../skills/fmp/scripts/gains.mjs'
import {cycle,cycleBatch} from '../skills/fmp/scripts/cycle.mjs'
import {pairedGain} from '../skills/fmp/scripts/engine.mjs'
contracts(3,[
 "an equal-quality 2x gain must hold in every declared pair",
 "ties, slowdowns and failed controls cannot hide behind faster rows",
 "no acceleration for a wrong baseline and no credit for slower repairs",
 "missing trials stay in the denominator and stop a combined cycle",
 "duplicate inputs and changed or missing evidence fail closed",
 "Blood enforces the 15% floor, quality and conservative timer bounds",
 "batch preserves each original check and unresolved job across the CLI",
 "batch rejects invalid IDs, unknown jobs, state changes and partial returns",
 "a majority win cannot certify an all-input win through the normal cycle"
],{
 gains,cycle,cycleBatch,pair:args=>pairedGain(...args),
 nonfinite:q=>{q.observations[0].beforeMs=NaN;return gains(q)}
},{cli:['gains'],batch:['cycle','--batch'],save:['cycle','--batch','--save'],loop:['cycle']})
