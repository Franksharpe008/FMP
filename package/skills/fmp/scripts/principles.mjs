// Source links are provenance only. No fetched content is loaded or executed.
import {readFileSync} from 'node:fs'
import {advise} from './advisor.mjs'
let entries
function catalog(){
  entries??=JSON.parse(readFileSync(new URL('../references/principles.json',import.meta.url),'utf8'))
  return entries
}
export function principles(){return structuredClone(catalog())}
export function guide(text,domain,variation=0){
  return advise(15,JSON.stringify({text:text.normalize('NFKC'),field:domain,variation}))
}
