// First Motion Protocol · Frank Sharpe · MIT
import {isolated} from './contracts.mjs'
import {rmSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {transform} from '../skills/fmp/scripts/discovery.mjs'
const fixture=name=>JSON.parse(readFileSync('examples/discovery/'+name+'.json'))
const spec=fixture('labels'),extension=fixture('extension')
isolated(72,({call})=>{
 return {
  spec:()=>spec,run:args=>call(...args),
  delay:ms=>new Promise(done=>setTimeout(()=>done(null),ms))
 }
})

isolated(23,({call,cwd:root})=>{
 const files=()=>readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.json'))
 let original
 return {
  spec:()=>spec,extension:()=>extension,
  transform:a=>transform(...a),run:args=>call(...args),
  stored:()=>files().map(n=>readFileSync(join(root,n),'utf8')).join(''),
  locate:()=>{original=join(root,files()[0]);return null},
  remove:()=>rmSync(original)??null
 }
})
