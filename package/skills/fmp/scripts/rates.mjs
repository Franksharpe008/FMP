// Frank Sharpe · MIT. Synchronous in-process price reviews.
// The list, region and amounts are immutable within a review. A full change
// starts a new review. Only the protected list and proposal can be replaced.
import {journalFor} from './lessons.mjs'
import {randomUUID} from 'node:crypto'
import {advise} from './advisor.mjs'
import {memoryPolicy,need,validAmount as amount} from './memory-port.mjs'
import {liveAction} from './engine.mjs'
import {word,shape as requireShape} from './resolve.mjs'
const shape=(x,keys)=>requireShape(x,keys,'Unexpected price review fields')
function prepare(d,terms){
 shape(d,terms)
 need(word(d.region)&&amount(d.old)&&amount(d.new)&&Array.isArray(d.rows)&&d.rows.length<=10000,'Invalid terms')
 const byId=new Map(),rows=[],flags=new Uint8Array(d.rows.length+1)
 for(const row of d.rows){
  need(Array.isArray(row)&&row.length===3,'Use three values per row')
  const [id,region,price]=row
  need(word(id)&&word(region)&&amount(price)&&!byId.has(id),'Invalid row or duplicate ID')
  byId.set(id,rows.length)
  flags[rows.length]=(region===d.region?1:0)|(price===d.old?2:0)
  rows.push([id,region,price])
 }
 return {byId,rows,region:d.region,old:d.old,new:d.new,flags,amounts:rows.map(row=>row[2])}
}
function evaluate(table,protectedIds,proposal){
 const {byId,amounts}=table,n=amounts.length
 need(Array.isArray(protectedIds)&&protectedIds.length<=n,'Invalid exceptions')
 const frozen=[...new Set(protectedIds)]
 need(frozen.length===protectedIds.length,'Duplicate exception')
 const codes=table.flags.slice()
 for(const id of frozen){
  const i=byId.get(id)
  need(i!==undefined,'Unknown exception')
  codes[i]|=4
 }
 // Object.is distinguishes signed zero. Only equality crosses the bridge.
 if(proposal.length!==n)codes[n]=1
 else for(let i=0;i<n;i++)codes[i]|=(Object.is(proposal[i],amounts[i])?8:0)|(Object.is(proposal[i],table.new)?16:0)
 const change=advise(386,codes,codes.length),prices=new Array(n)
 for(let i=0;i<n;i++)prices[i]=change[i]?table.new:amounts[i]
 return {table,protectedIds:frozen,proposal:proposal.slice(0,n+1),prices,repaired:!!change[n]}
}
export function createRates({learn=false,cwd=process.cwd()}={}){
 const observe=learn?journalFor(cwd,true):null
 let state=new Map(),revision=null,age=0,closed=false
 return function review(msg){
  need(!closed,'Review closed')
  const initial=revision===null
  shape(msg,['revision',initial?'open':'patch','final'])
  const changes=initial?msg.open:msg.patch
  const {full,nextAge,fields,terms}=memoryPolicy(592,{first:initial,age,finalValid:typeof msg.final==='boolean',
   status:liveAction(true,msg.final===true,msg.revision===revision,age),count:Array.isArray(changes)?changes.length:null})
  const next=new Map(state),changed=new Set(),results=[],records=[]
  for(const x of changes){
   shape(x,fields)
   need(word(x.id)&&!changed.has(x.id)&&(initial||state.has(x.id)),'Duplicate or missing group')
   need(Array.isArray(x.proposal)&&x.proposal.length<=10000,'Supply the proposed price list')
   const table=initial?prepare(x.terms,terms):state.get(x.id).table
   next.set(x.id,evaluate(table,initial?x.terms.protected:x.protected,x.proposal))
   changed.add(x.id)
  }
  for(const [id,v] of next){
   if(!changed.has(id)&&!full)continue
   if(!changed.has(id)){
    const fresh=evaluate(v.table,v.protectedIds,v.proposal)
    need(fresh.repaired===v.repaired&&fresh.prices.every((p,i)=>p===v.prices[i]),'Price audit failed')
   }
   results.push({id,prices:v.prices.slice(),repaired:v.repaired})
   if(observe){
    const {rows,region,old}=v.table
    const input={prices:{rows,region,old,new:v.table.new,protected:v.protectedIds}}
    records.push({request:{work:{input}},value:{result:{checked:{repaired:v.repaired?['prices']:[]}}}})
   }
  }
  const learning=observe&&observe(records,records)
  if(msg.final){observe?.flush();closed=true}
  revision=randomUUID();state=closed?new Map():next;age=nextAge
  return {revision,results,full,learning,final:closed}
 }
}
