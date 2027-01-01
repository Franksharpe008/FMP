#!/usr/bin/env node
// First Motion Protocol · Frank Sharpe · MIT
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
const url=p=>new URL('./package/'+p,import.meta.url)
if(process.argv.length===3&&process.argv[2]==='--version'){
  console.log('FMP '+JSON.parse(readFileSync(url('package.json'))).version)
}else{
  const entry=url('skills/fmp/scripts/fmp.mjs')
  process.argv[1]=fileURLToPath(entry)
  entry.search='installed'
  await import(entry)
}
