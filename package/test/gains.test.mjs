import {contracts} from './contracts.mjs'
import {gains} from '../skills/fmp/scripts/gains.mjs'
import {cycle,cycleBatch} from '../skills/fmp/scripts/cycle.mjs'
import {pairedGain} from '../skills/fmp/scripts/engine.mjs'
contracts(3,{
 gains,cycle,cycleBatch,pair:args=>pairedGain(...args),
 nonfinite:q=>{q.observations[0].beforeMs=NaN;return gains(q)}
},{cli:['gains'],batch:['cycle','--batch'],save:['cycle','--batch','--save'],loop:['cycle']})
