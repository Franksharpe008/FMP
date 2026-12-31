// Example only. In a real integration the host rebuilds current from its own trusted records.
import {readFileSync} from 'node:fs'
import {strictRecord} from '../../skills/fmp/scripts/strict-record.mjs'
const load=path=>strictRecord(readFileSync(path,'utf8'))
const current=load(process.argv[2]),receipt=load(process.argv[3])
const destinations={ready:'verified',review:'desk',recheck:'returns'}
const proposal={price:'verified',label:'verified',export:'desk'}
console.log(JSON.stringify({current,receipt,destinations,proposal}))
