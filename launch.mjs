#!/usr/bin/env node
// FMP launcher · Frank Sharpe · MIT
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
const entry = fileURLToPath(new URL('./package/skills/fmp/scripts/fmp.mjs',import.meta.url))
const version = JSON.parse(readFileSync(new URL('./package/package.json',import.meta.url))).version
const argv = process.argv.slice(2)
if(argv.length===1 && argv[0]==='--version'){
  console.log('FMP '+version)
} else {
  if(argv[0]==='dev'){
    if(argv.length===3 && argv[1]==='conduct' && argv[2]==='--prepare'){
      // Only defaults on new unsigned work. Never edit an approved or sealed job.
      const {strictRecord}=await import('./package/skills/fmp/scripts/strict-record.mjs')
      let raw=readFileSync(0,'utf8')
      try{
        const job=strictRecord(raw)
        if(!job || typeof job!=='object' || Array.isArray(job) || 'contract' in job || 'snapshot' in job)
          throw Error('Expected an unsealed job object')
        if(!Object.hasOwn(job,'retroPlus')){
          const at=raw.indexOf('{')+1
          raw=raw.slice(0,at)+'"retroPlus":["diagnosis","repair","recovery"]'+(Object.keys(job).length?',':'')+raw.slice(at)
        }
      }catch{
        console.error('FMP requires one unsealed JSON job with unique fields. See fmp help dev conduct.')
        process.exit(2)
      }
      const result=spawnSync(process.execPath,[entry,...argv],{input:raw,stdio:['pipe','inherit','inherit']})
      if(result.error)throw result.error
      process.exit(result.status??2)
    }
    const switches=new Map([['dev focus','--rank'],['dev focus --verify','--rank-verify'],
       ['dev repair','--lean'],['dev repair --check','--screen'],['dev evolve --adapt','--adapt-local']])
    const routed=switches.get(argv.join(' '))
    if(routed && argv.length<=3 && argv.every(x=>x.length>0&&!/\s/.test(x)))argv[2]=routed
  }
  process.argv=[process.execPath,entry,...argv]
  await import(new URL('./package/skills/fmp/scripts/fmp.mjs',import.meta.url))
}
