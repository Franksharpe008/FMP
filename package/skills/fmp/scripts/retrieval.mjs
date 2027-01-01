// Frank Sharpe · MIT. Lexical retrieval. Ranking cannot override input rules.
import {principles} from './principles.mjs'
import {memoryPolicy as check} from './memory-port.mjs'
const terms=s=>new Set(s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(x=>x.length>1))

// Preserve native JavaScript log rounding and the original term order.
// Only postings for words in the query cross the module boundary.
export function makeIndex(documents){
 const docs=documents.map(d=>({...d})),vocab=new Map()
 const rows=docs.map(d=>[...terms(d.text)])
 for(const [i,row] of rows.entries())for(const token of row){
  if(!vocab.has(token))vocab.set(token,{ids:[],offset:vocab.size*docs.length})
  vocab.get(token).ids.push(i)
 }
 const unit=(1+Math.log(docs.length+1))/255
 for(const t of vocab.values())t.weight=1+Math.log((docs.length+1)/(1+t.ids.length))
 const norms=rows.map(row=>Math.sqrt(row.reduce((s,t)=>s+vocab.get(t).weight**2,0))||1)
 const matrix=new Uint8Array(rows.length*vocab.size)
 for(const {weight,ids,offset} of vocab.values())for(const i of ids)matrix[offset+i]=Math.floor(weight/norms[i]/unit)
 const stats={weights:matrix.length,bytes:matrix.byteLength,floatBytes:matrix.length*4}
 function query(text,limit=3,mode='exact'){
  if(typeof text!=='string'||text.length>32768||!Number.isInteger(limit)||limit<1||limit>10||
     !['exact','compact','coarse'].includes(mode))throw Error('Invalid retrieval query')
  const matches=[]
  for(const t of terms(text))if(vocab.has(t)){
   const {ids,offset,weight}=vocab.get(t)
   matches.push({weight,ids,bytes:mode==='exact'?undefined:ids.map(i=>matrix[offset+i])})
  }
  return check(109,{mode,limit,norms,terms:matches}).map(i=>({...docs[i]}))
 }
 return {query,stats}
}
const builtin=check(109,{mode:'rules'})
export const rules=Object.freeze(Object.fromEntries(builtin.map(x=>[x.id,x.check])))
export function catalog(){
 return [...builtin.map(d=>({...d})),
 ...principles().map(x=>({id:x.repo,text:[...x.signals,...x.domains,x.check,x.move].join(' '),check:x.check,source:x.source}))]
}
let index
export function related(goal,mode='exact'){
 index??=makeIndex(catalog())
 return index.query(goal,3,mode).filter(d=>!Object.hasOwn(rules,d.id)).slice(0,2).map(({id,source,check})=>({id,source,check}))
}
