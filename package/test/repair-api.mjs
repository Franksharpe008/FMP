import {contracts} from './contracts.mjs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'

const driver=fileURLToPath(new URL('./repair-api.py',import.meta.url))
export function repairs(id,titles){
 contracts(id,titles,{
   digest:s=>createHash('sha256').update(s).digest('hex'),
   check:q=>JSON.parse(execFileSync('python3',['-I','-B',driver],{input:JSON.stringify(q),encoding:'utf8'}))
 })
}
