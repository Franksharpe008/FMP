// First Motion Protocol · Frank Sharpe · MIT
import {contracts,example} from './contracts.mjs'
import {assess,digest,select} from '../skills/fmp/scripts/engine.mjs'
import {domains} from '../skills/fmp/scripts/cases.mjs'
contracts(25,{
 read:name=>{
  if(!/^[a-z0-9][a-z0-9.-]+$/.test(name))throw Error('Invalid evidence key')
  return example('evidence/'+name)
 },
 assess,
 digest:rows=>digest(JSON.stringify(rows)),
 examples:id=>domains[id].inputs,
 chosen:({card,profile,id})=>{
  const answer=select(domains[id].ask,[card],profile)
  return answer===card?'self':answer===null?'none':'other'
 }
})
