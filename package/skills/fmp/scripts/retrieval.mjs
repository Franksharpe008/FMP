// Frank Sharpe · MIT. Lexical retrieval. Ranking cannot override input rules.
import {principles} from './principles.mjs'
import {memoryPolicy as check} from './memory-port.mjs'
const terms=s=>new Set(s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(x=>x.length>1))

// Preserve native JavaScript log rounding and the original term order.
// Only postings for words in the query cross the module boundary.
function prepare(rows,weights,count){
 // Bound both numeric JSON packets before serialization. A term can need
 // a weight, two arrays and one (document, byte) pair per occurrence.
 const capacity=128+32*rows.length+80*count+rows.reduce((n,row)=>n+16*row.length,0)
 if(capacity<=16777216)return check(504,{rows,weights},capacity)
 const columns=[]
 rows.forEach((row,i)=>row.forEach(k=>(columns[k]??={ids:[]}).ids.push(i)))
 for(const c of columns)c.weight=weights[c.ids.length]
 const norms=rows.map(row=>Math.sqrt(row.reduce((n,k)=>n+columns[k].weight**2,0))||1)
 return {columns,norms}
}
export function makeIndex(documents){
 const docs=documents.map(d=>({...d})),vocab=new Map()
 const n=docs.length
 const rows=docs.map(d=>Array.from(terms(d.text),word=>{
  if(!vocab.has(word))vocab.set(word,vocab.size)
  return vocab.get(word)
 }))
 const weights=Array.from({length:n+1},(_,i)=>1+Math.log((n+1)/(i+1)))
 const {norms,columns}=prepare(rows,weights,vocab.size)
 const matrix=new Uint8Array(n*vocab.size)
 columns.forEach(({ids,bytes,weight},i)=>{
  ids.forEach((id,j)=>matrix[i*n+id]=bytes?bytes[j]:Math.floor(weight/norms[id]/(weights[0]/255)))
  delete columns[i].bytes
 })
 const stats={weights:matrix.length,bytes:matrix.byteLength,floatBytes:matrix.length*4}
 function query(text,limit=3,mode='exact'){
  if(typeof text!=='string'||text.length>32768||!Number.isInteger(limit)||limit<1||limit>10||
     !['exact','compact','coarse'].includes(mode))throw Error('Invalid retrieval query')
  const matches=[]
  for(const t of terms(text))if(vocab.has(t)){
   const i=vocab.get(t),{ids,weight}=columns[i]
   matches.push({weight,ids,bytes:mode==='exact'?undefined:ids.map(id=>matrix[i*n+id])})
  }
  return check(109,{mode,limit,norms,terms:matches}).map(i=>({...docs[i]}))
 }
 return {query,stats}
}
const builtin=check(109,{mode:'rules'})
export const rules=Object.freeze(Object.fromEntries(builtin.map(x=>[x.id,x.check])))
export const catalog=()=>check(594,principles(),65536)
let index
export function related(goal,mode='exact'){
 index??=makeIndex(catalog())
 return check(232,index.query(goal,3,mode))
}
