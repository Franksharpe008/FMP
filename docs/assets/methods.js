// Frank Sharpe · First Motion Protocol · MIT
// Shared by the CLI and the offline page. No execution of arbitrary code or text.
;(function(root,factory){
  if(typeof module==='object' && module.exports)module.exports=factory
  else root.FMPMethods=factory(JSON.stringify)
})(globalThis,function(hash){
'use strict'
const need=(x,msg)=>{if(!x)throw Error(msg)}
const same=(a,b)=>Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const ops={
 trim:xs=>xs.map(s=>s.trim()),
 compact:xs=>xs.map(s=>s.replace(/\s+/gu,' ')),
 lower:xs=>xs.map(s=>s.toLowerCase()),
 upper:xs=>xs.map(s=>s.toUpperCase()),
 nonempty:xs=>xs.filter(x=>x.length),
 unique:xs=>[...new Set(xs)],
 basename:xs=>xs.map(x=>x.split(/[\\/]/u).at(-1)),
 stem:xs=>xs.map(x=>x.lastIndexOf('.')>0?x.slice(0,x.lastIndexOf('.')):x),
 sort:xs=>xs.slice().sort(),
 reverse:xs=>xs.slice().reverse(),
}
const vocabulary=Object.freeze(Object.keys(ops))
function bounded(list,max,accept,error){
 need(Array.isArray(list)&&list.length<=max&&Array.from(list).every(accept),error)
 return list
}
const values=(v,max=48)=>bounded(v,max,x=>typeof x==='string'&&x.length<=192,'Expected a bounded list of text values')
const valid=p=>bounded(p,8,k=>typeof k==='string'&&Object.hasOwn(ops,k),'Unknown or excessive operations')
function transform(input,program){
 return valid(program).reduce((xs,name)=>ops[name](xs),values(input,4096).slice())
}
function labels(rows,n){
 need(Array.isArray(rows)&&rows.length>=n&&rows.length<=12,'Missing or excessive evidence')
 for(const pair of rows){values(pair?.input);values(pair?.expected)}
}
// The offline comparison script installs this engine after the method API.
const engine=()=>typeof module==='object'&&module.exports?require('./core.cjs'):globalThis.fmpCsvEngine()
const mask=banned=>vocabulary.reduce((m,k,i)=>banned.has(k)?m|1<<i:m,0)
const encode=steps=>steps.reduce((n,k)=>n*11+1+vocabulary.indexOf(k),0)
function decode(code){
 const steps=[]
 for(;code;code=Math.floor(code/11))steps.unshift(vocabulary[code%11-1])
 return steps
}
function search(rows,banned,seed,deadline){
 const start=rows.map(r=>r.input),seen=new Set([hash(start)]),pool=[start,start]
 const matches=out=>rows.every((r,i)=>same(out[i],r.expected))
 if(matches(start))return {program:[],evaluated:0}
 const hint=seed?.length&&seed.length<=6&&!seed.some(k=>banned.has(k))?encode(valid(seed)):0
 const core=engine(),skip=mask(banned),n=core.method_words(),p=core.blood_alloc(n*4,16)>>>0
 need(p,'No method workspace')
 let out=start,fresh=-1
 try{
  for(;;){
   const code=core.method_step(p,n,skip,hint,fresh,+(performance.now()>=deadline))
   const [slot,parent,evaluated]=new Int32Array(core.memory.buffer,p,3)
   need(code!==-3,'Invalid method state')
   if(code<0)return {evaluated,reason:code===-2?'budget exhausted':'no match within the search limits'}
   if(slot>=0)pool[slot]=out
   out=parent<0?start.map(xs=>transform(xs,seed)):pool[parent].map(ops[vocabulary[code%11-1]])
   if(matches(out))return {program:decode(code),evaluated}
   const before=seen.size
   fresh=+(parent>=0&&seen.add(hash(out)).size>before)
  }
 }finally{core.blood_free(p,n*4)}
}
// Use the actual transformation for independent property checks.
const failures={
 idempotent:(x,y,p)=>!same(transform(y,p),y),
 'keep-count':(x,y)=>y.length!==x.length,
 unique:(x,y)=>new Set(y).size!==y.length,
 nonblank:(x,y)=>y.some(v=>!v.trim())
}
function probe(program,checks){
 const rows=[[' x ','X','x',''],['B','a','B'],['a.b.c','dir/x.txt','b.b.b'],['  ','', '0'],['red','RED','red'],['A B','a  b']]
 return [...checks].map(check=>{
  const fail=typeof check==='string'&&Object.hasOwn(failures,check)?failures[check]:()=>false
  const failed=rows.filter(x=>fail(x,transform(x,program),program)).length
  return {check,trials:rows.length,failed}
 })
}
function properties(list){
 need(Array.isArray(list)&&list.length<=4&&new Set(list).size===list.length&&
  list.every(x=>typeof x==='string'&&Object.hasOwn(failures,x)),'Invalid declared property')
 return list.slice().sort()
}
// Challenge only alternatives consistent with all reserved answers and properties.
function ambiguity(program,banned,rows,checks){
 const probes=[['Fox',' fox ','FOX'],['blue  sky','BLUE SKY'],['A.B.C','A.B','blue'],[' C ','B','b','A'],['box/a','a','BOX/B'],['  ','','X']]
 const core=engine(),source=encode(program),skip=mask(banned)
 for(let i=0;;i++){
  const code=core.method_variant(source,skip,i)
  if(code<0)return null
  const other=decode(code)
  if(!rows.every(r=>same(transform(r.input,other),r.expected))||probe(other,checks).some(v=>v.failed))continue
  for(const input of probes){
   const current=transform(input,program),alternative=transform(input,other)
   if(!same(current,alternative))return {input,current,alternative}
  }
 }
}

// Proposals never persist a method. Only the installed CLI may keep one.
function propose(examples,holdout){
 labels(examples,3);labels(holdout,2)
 const all=[...examples,...holdout]
 need(new Set(all.map(r=>hash(r.input))).size===all.length,'Use a different input in every row.')
 const banned=new Set()
 const found=search(examples,banned,null,performance.now()+1200)
 if(!found.program)return {...found,passed:false}
 const predictions=holdout.map(({input})=>transform(input,found.program))
 const failed=predictions.flatMap((y,i)=>same(y,holdout[i].expected)?[]:[i])
 const answer={...found,passed:!failed.length,failed,predictions}
 if(!failed.length)answer.question=ambiguity(found.program,banned,all,[])
 return answer
}
return Object.freeze({values,labels,valid,vocabulary,transform,search,probe,properties,ambiguity,propose})
})
