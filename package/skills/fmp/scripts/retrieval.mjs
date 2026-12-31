// Frank Sharpe · MIT. Lexical retrieval. Ranking cannot override input rules.
import {principles} from './principles.mjs'
const tokenize=s=>s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(x=>x.length>1)??[]
const terms=s=>new Set(tokenize(s))
const order=(a,b)=>b.score-a.score||a.index-b.index

// Store rounded-down weights. The missing fraction of every term is under one
// byte unit. Keep ties and rescore every document that might reach the cutoff.
export function makeIndex(documents){
 const docs=documents.map(d=>({...d})),df=new Map(),vocab=new Map()
 const rows=docs.map(d=>terms(d.text))
 for(const row of rows)for(const token of row)df.set(token,(df.get(token)||0)+1)
 const weight=t=>1+Math.log((docs.length+1)/(1+df.get(t)))
 const unit=(1+Math.log(docs.length+1))/255
 const norms=rows.map(r=>Math.sqrt([...r].reduce((s,t)=>s+weight(t)**2,0))||1)
 const precise=(i,t)=>weight(t)/norms[i]
 for(const [t] of df)vocab.set(t,vocab.size)
 const matrix=new Uint8Array(rows.length*vocab.size)
 rows.forEach((r,i)=>{for(const t of r)matrix[i*vocab.size+vocab.get(t)]=Math.floor(precise(i,t)/unit)})
 const stats={weights:matrix.length,bytes:matrix.byteLength,floatBytes:matrix.length*4}
 function query(text,limit=3,mode='exact'){
  if(typeof text!=='string'||text.length>32768||!Number.isInteger(limit)||limit<1||limit>10||
     !['exact','compact','coarse'].includes(mode))throw Error('Invalid retrieval query')
  const tokens=[...terms(text)].filter(t=>vocab.has(t))
  const exact=i=>tokens.reduce((s,t)=>s+(rows[i].has(t)?precise(i,t):0),0)
  let pool=[]
  if(mode==='exact'){
   for(let i=0;i<docs.length;i++)pool.push({index:i,score:exact(i)})
  }else{
   for(let i=0;i<docs.length;i++){
    let score=0
    for(const t of tokens)score+=matrix[i*vocab.size+vocab.get(t)]
    pool.push({index:i,score})
   }
   if(mode==='compact'){
    const cutoff=pool.sort(order)[limit-1]?.score??0
    pool=pool.filter(r=>r.score+tokens.length>=cutoff)
    for(const r of pool)r.score=exact(r.index)
   }
  }
  return pool.filter(r=>r.score>0).sort(order).slice(0,limit).map(({index})=>({...docs[index]}))
 }
 return {query,stats}
}
export const rules=Object.freeze({
 files:'Check the final extension case-insensitively. Keep the original filenames and order.',
 stale:'A completed result must match both the current run and version. A restart can invalidate an earlier result.',
 prices:'Apply the regional replacement only to matching amounts. Keep all protected IDs unchanged.',
 frames:'Count the first sample. Step through the last allowed frame inclusively.'
})
const cues={files:'filename filenames suffix extension csv backup uppercase lowercase',stale:'restart restarted stale jobs run version revisions',prices:'price prices invoice protected exemptions exceptions discount region frozen',frames:'timing frames animation stride sampling sampled motion'}
export function catalog(){
 return [...Object.keys(cues).map(id=>({id,text:cues[id]+' '+rules[id],check:rules[id],source:'FMP rule'})),
 ...principles().map(x=>({id:x.repo,text:[...x.signals,...x.domains,x.check,x.move].join(' '),check:x.check,source:x.source}))]
}
let index
export function related(goal,mode='exact'){
 index??=makeIndex(catalog())
 return index.query(goal,3,mode).filter(d=>!Object.hasOwn(rules,d.id)).slice(0,2).map(({id,source,check})=>({id,source,check}))
}
