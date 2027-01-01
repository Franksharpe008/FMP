// First Motion Protocol · Frank Sharpe · MIT
import {isolated,packagePath,readJSON} from './contracts.mjs'
import {readdirSync} from 'node:fs'
import {inspire,originality,creativeContext} from '../skills/fmp/scripts/creative.mjs'
import {creativeReview} from '../skills/fmp/scripts/engine.mjs'
const example=packagePath('examples/originality.json')
isolated(9,({cwd,call:cli})=>{
 return {
  inspire:a=>inspire(...a),originality,creativeContext,creativeReview:a=>creativeReview(...a),
  fixture:()=>readJSON(example),
  workspace:()=>cwd,
  files:()=>readdirSync(cwd),variation:x=>cli(['inspire','1'],x),start:x=>cli(['start'],x),
  hook:x=>cli(['hook'],x),example:x=>cli(['originality',example],x)
 }
})
