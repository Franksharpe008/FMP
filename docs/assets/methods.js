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
function values(v,max=48){
 need(Array.isArray(v)&&v.length<=max&&Array.from(v).every(x=>typeof x==='string'&&x.length<=192),'Expected a bounded list of text values')
 return v
}
function valid(program){
 need(Array.isArray(program)&&program.length<=8&&Array.from(program).every(k=>typeof k==='string'&&Object.hasOwn(ops,k)),'Unknown or excessive operations')
 return program
}
function transform(input,program){
 return valid(program).reduce((xs,name)=>ops[name](xs),values(input,4096).slice())
}
function labels(rows,n){
 need(Array.isArray(rows)&&rows.length>=n&&rows.length<=12,'Missing or excessive evidence')
 for(const pair of rows){values(pair?.input);values(pair?.expected)}
}
// Breadth-first search. Merge equivalent outputs only on training examples.
// A previously checked pipeline may seed a new search. Its answer is never assumed correct.
function search(rows,banned,seed,deadline){
 const start=rows.map(x=>x.input),init={steps:[],out:start}
 const queue=[init],seen=new Set([hash(start)])
 let evaluated=0
 const matches=out=>rows.every((r,i)=>same(out[i],r.expected))
 if(matches(start))return {program:[],evaluated}
 if(seed?.length&&seed.length<=6&&!seed.some(k=>banned.has(k))){
  const out=start.map(xs=>transform(xs,seed))
  evaluated++
  if(matches(out))return {program:seed.slice(),evaluated}
  queue.unshift({steps:seed,out})
 }
 for(let pos=0;pos<queue.length;pos++){
  const {steps,out}=queue[pos]
  if(steps.length>=6)continue
  for(const key of vocabulary){
   if(banned.has(key))continue
   if(evaluated>=5000||performance.now()>=deadline)return {evaluated,reason:'budget exhausted'}
   const next=out.map(ops[key])
   evaluated++
   const program=[...steps,key]
   if(matches(next))return {program,evaluated}
   const id=hash(next)
   if(!seen.has(id)&&queue.length<1200){seen.add(id);queue.push({steps:program,out:next})}
  }
 }
 return {evaluated,reason:'no match within the search limits'}
}
// Only test properties declared by the task owner. Counterexamples are synthetic.
function probe(program,checks){
 const results=[]
 for(const check of checks){
  const samples=[[' x ','X','x',''],['B','a','B'],['a.b.c','dir/x.txt','b.b.b'],['  ','', '0'],['red','RED','red'],['A B','a  b']]
  let failed=0
  for(const input of samples){
   const y=transform(input,program)
   if(check==='idempotent'&&!same(transform(y,program),y))failed++
   if(check==='keep-count'&&y.length!==input.length)failed++
   if(check==='unique'&&new Set(y).size!==y.length)failed++
   if(check==='nonblank'&&y.some(v=>!v.trim()))failed++
  }
  results.push({check,trials:samples.length,failed})
 }
 return results
}
function properties(list){
 need(Array.isArray(list)&&list.length<=4&&new Set(list).size===list.length&&
  list.every(x=>['idempotent','keep-count','unique','nonblank'].includes(x)),'Invalid declared property')
 return list.slice().sort()
}
// Find a question that distinguishes two otherwise consistent methods.
// Neither a witness nor an alternative changes the current expected answers.
function ambiguity(program,banned,rows,checks){
 const probes=[['Fox',' fox ','FOX'],['blue  sky','BLUE SKY'],['A.B.C','A.B','blue'],[' C ','B','b','A'],['box/a','a','BOX/B'],['  ','','X']]
 const alternatives=[]
 for(let i=0;i<program.length;i++){
   alternatives.push(program.filter((_,k)=>k!==i))
   if(i>0){
    const copy=program.slice()
    copy.splice(i-1,2,program[i],program[i-1])
    alternatives.push(copy)
   }
 }
 for(const k of vocabulary)if(!banned.has(k))alternatives.push([k,...program],[...program,k])
 for(const other of alternatives){
  if(other.length>8||!rows.every(r=>same(transform(r.input,other),r.expected))||probe(other,checks).some(v=>v.failed))continue
  for(const input of probes){
   const current=transform(input,program),alternative=transform(input,other)
   if(!same(current,alternative))return {input,current,alternative}
  }
 }
 return null
}

// The browser can propose a method and challenge it. Only the installed engine
// can decide to keep it, after the local Blood and scope checks.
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
