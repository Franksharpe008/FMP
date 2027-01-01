// Frank Sharpe · MIT. Synchronous in-process price reviews.
// The list, region and amounts are immutable within a review. A full change
// starts a new review. Only the protected list and proposal can be replaced.
import {journalFor} from './lessons.mjs'
import {randomUUID} from 'node:crypto'
import {advise} from './advisor.mjs'
import {liveAction} from './engine.mjs'
const need=(ok,m)=>{if(!ok)throw Error(m)}
const word=x=>typeof x==='string'&&x.length<=512&&x.trim()!==''&&!/[\p{Cc}\p{Cf}\p{Cs}]/u.test(x)
const amount=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12
function shape(x,keys){
 need(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k)),'Unexpected price review fields')
}
function prepare(d){
 shape(d,['rows','region','old','new','protected'])
 need(word(d.region)&&amount(d.old)&&amount(d.new)&&Array.isArray(d.rows)&&d.rows.length<=10000,'Invalid terms')
 const byId=new Map(),rows=[],prices=[],inRegion=[]
 for(const row of d.rows){
  need(Array.isArray(row)&&row.length===3,'Use three values per row')
  const [id,region,price]=row
  need(word(id)&&word(region)&&amount(price)&&!byId.has(id),'Invalid row or duplicate ID')
  byId.set(id,rows.length)
  rows.push([id,region,price])
  prices.push(price)
  inRegion.push(region===d.region)
 }
 const selected=advise(140,JSON.stringify({inRegion,prices,old:d.old}),65536)
 need(!selected.error,selected.error)
 for(const i of selected)prices[i]=d.new
 return {byId,rows,region:d.region,old:d.old,new:d.new,base:prices}
}
function evaluate(table,protectedIds,proposal){
 const {byId,rows,old,region}=table
 need(Array.isArray(protectedIds)&&protectedIds.length<=rows.length,'Invalid exceptions')
 const frozen=new Set(protectedIds)
 need(frozen.size===protectedIds.length,'Duplicate exception')
 const prices=table.base.slice(),locked=new Uint8Array(rows.length)
 for(const id of frozen){
  const i=byId.get(id)
  need(i!==undefined&&rows[i][0]===id,'Unknown exception')
  prices[i]=rows[i][2]
  locked[i]=1
 }
 let agree=proposal.length===prices.length
 for(let i=0;i<rows.length;i++){
  const row=rows[i],expected=locked[i]||row[1]!==region||row[2]!==old?row[2]:table.new
  need(prices[i]===expected,'Disagreement on a price')
  if(agree&&!Object.is(proposal[i],expected))agree=false
 }
 return {table,protectedIds:[...frozen],proposal:proposal.slice(0,rows.length+1),prices,repaired:!agree}
}
export function createRates({learn=false,cwd=process.cwd()}={}){
 const observe=learn?journalFor(cwd,true):null
 let state=new Map(),revision=null,age=0,closed=false
 return function review(msg){
  need(!closed,'Review closed')
  const initial=revision===null
  shape(msg,['revision',initial?'open':'patch','final'])
  const changes=initial?msg.open:msg.patch
  const reuse=liveAction(true,msg.final===true,msg.revision===revision,age)
  need(typeof msg.final==='boolean'&&reuse>=0,'Invalid review revision')
  need(Array.isArray(changes)&&changes.length<=128&&(!initial||changes.length>0),'Invalid review size')
  const full=initial||!reuse
  const next=new Map(state),changed=new Set(),results=[],records=[]
  for(const x of changes){
   shape(x,initial?['id','terms','proposal']:['id','protected','proposal'])
   need(word(x.id)&&!changed.has(x.id)&&(initial||state.has(x.id)),'Duplicate or missing group')
   need(Array.isArray(x.proposal)&&x.proposal.length<=10000,'Supply the proposed price list')
   const table=initial?prepare(x.terms):state.get(x.id).table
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
  revision=randomUUID();state=closed?new Map():next;age=full?0:age+1
  return {revision,results,full,learning,final:closed}
 }
}
