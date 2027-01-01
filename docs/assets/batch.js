// First Motion Protocol · Frank Sharpe · MIT
// Identical in the browser and Node. It cannot read a file or contact a service.
;(function (root, factory) {
  const api = factory()
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.FMPBatch = api
})(globalThis, () => {
  'use strict'
  const engine=()=>typeof module==='object'&&module.exports?require('./core.cjs'):globalThis.fmpCsvEngine()
  function fail(issue,side,record,field){
    const read=engine().batch_problem
    let s='',c
    while((c=read(issue,s.length)))s+=String.fromCharCode(c)
    const prefix=issue<10?side+' CSV record '+record+'. ':''
    throw Error(prefix+s.replace('{side}',side).replace('{record}',record).replace('{field}',field))
  }
  const columns = {expected:['id','run','value','keep'], returned:['id','run','value']}
  const limit = 10000
  const maxBytes = 1048576
  const order = (a,b) => a < b ? -1 : a > b ? 1 : 0
  const sort = pairs => pairs.sort((a,b) => order(a[0],b[0]) || order(a[1],b[1]))
  function memory(size,fn){
    const core=engine(),p=core.blood_alloc(size,16)>>>0
    if(!p)throw Error('Unable to allocate record offsets')
    try{return fn(core,p)}finally{core.blood_free(p,size)}
  }
  function validateRows(rows,side){
    const names=columns[side],seen=new Set()
    if(!Array.isArray(rows)||rows.length>limit)fail(10,side)
    if(side==='expected'&&!rows.length)fail(11)
    return memory(1024,(core,p)=>{
      for(const [i,row] of rows.entries()){
        const at=i+1
        if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).length!==names.length||
           !names.every(k=>Object.hasOwn(row,k)))fail(12,side,at,names.join(', '))
        for(let j=0;j<3;j++){
          const k=names[j],v=row[k],n=typeof v==='string'&&v.length<=512?v.length:0
          const units=new Uint16Array(core.memory.buffer,p,n)
          for(let u=0;u<n;u++)units[u]=v.charCodeAt(u)
          let code=core.batch_field(j,p,n)
          if(code!==13&&j<2){
            const line=row[k]
            if(line!==v)code=/[\r\n\t]/.test(line)?14:0
          }
          if(code)fail(code,side,at,k)
        }
        if(side==='expected'){
          if(typeof row.keep!=='boolean')fail(15,side,at)
          if(seen.has(row.id))fail(16,side,at)
          seen.add(row.id)
        }
      }
      return rows
    })
  }
  function validate(batch){
    if(!batch||Object.keys(batch).length!==2||!Object.hasOwn(batch,'expected')||!Object.hasOwn(batch,'returned'))fail(17)
    for(const side of Object.keys(columns))validateRows(batch[side],side)
  }
  // Release both buffers before any caller-supplied selection or run check.
  function transfer(input,count,run,copy=false){
    const offset=(input.byteLength+3)&~3
    return memory(Math.max(16,offset+count*4),(core,src)=>{
      new input.constructor(core.memory.buffer,src,input.length).set(input)
      const dst=src+offset,n=run(core,src,dst)
      if(n<0)fail(21)
      if(copy)input.set(new Uint8Array(core.memory.buffer,src,input.length))
      return new Int32Array(core.memory.buffer,dst,n).slice()
    })
  }
  function scan(bytes,side,width){
    const n=bytes.length,cap=Math.min(n+1,width*10001)
    return transfer(bytes,cap,(core,p,q)=>{
      const count=core.batch_csv(p,n,width,q,cap)
      if(count>0)return count
      fail(-count%16,side,Math.floor(-count/16),columns[side].join(','))
    },true)
  }
  function parseCSV(text,side){return decodeCSV(text,side)}
  function decodeCSV(text,side,select){
    if(!Object.hasOwn(columns,side))fail(18)
    const keys=columns[side]
    if(typeof text!=='string'||text.length>maxBytes)fail(19,side)
    if(/[\ud800-\udfff]/u.test(text))fail(20)
    const encoded=new TextEncoder().encode(text)
    if(encoded.length>maxBytes)fail(19,side)
    const bytes=text.startsWith('\ufeff')?encoded.subarray(3):encoded
    const spans=scan(bytes,side,select?128:keys.length)
    const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
    const rows=[]
    let fields=[],indices,header=true,start=0
    for(const code of spans){
      const stop=Math.abs(code)-1
      fields.push(decoder.decode(bytes.subarray(start,stop)))
      start=stop
      if(code>0)continue
      if(header){
        if(select)indices=select(fields.slice(),keys.slice())
        header=false
      }else if(select&&!indices)rows.push(null)
      else{
        if(indices)fields=indices.map(i=>fields[i])
        if(keys.length===4){
          if(select&&!['true','false'].includes(fields[3]))fail(9,side,rows.length+2)
          fields[3]=fields[3]==='true'
        }
        rows.push(Object.fromEntries(keys.map((k,i)=>[k,fields[i]])))
      }
      fields=[]
    }
    return select&&!indices?rows.length:validateRows(rows,side)
  }
  function inspect({expected,returned},mode,restart,ordered=true){
    const ids=new Map(),terms=new Map(),rows=new Int32Array((expected.length+returned.length)*4)
    const intern=(map,x)=>map.get(x)||map.set(x,map.size+1).size
    let at=0
    for(const list of [expected,returned])for(const r of list){
      rows[at++]=intern(ids,r.id)
      rows[at++]=intern(terms,r.run)
      rows[at++]=intern(terms,r.value)
      rows[at++]=+(r.keep===true)
    }
    const labels=[...ids.keys()],n=labels.length,size=restart?3*n:n
    const scratch=mode?n+1+at/4:0
    const flags=transfer(rows,size+scratch,(core,p,q)=>{
      if(core.batch_call(mode,p,at,expected.length,q,size,q+size*4,scratch)!==0)fail(21)
      return size
    })
    if(restart){
      const matches=[]
      for(let i=0;i<n;i++)if(flags[n+i])matches.push(i)
      matches.sort((a,b)=>order(labels[a],labels[b]))
      const checks=matches.length?restart(matches.map(i=>{
        const a=expected[flags[n+i]-1],b=returned[flags[2*n+i]-1]
        return [a.id,a.run,b.id,b.run]
      })):[]
      if(!Array.isArray(checks)||checks.length!==matches.length)fail(22)
      for(const [i,k] of matches.entries()){
        if(typeof checks[i]!=='boolean')fail(23)
        flags[2*n+k]=checks[i]?1:0
      }
    }
    const names=['missing','stale','protected','wrong','duplicate','unexpected'],found=[]
    const pairs=transfer(flags,2*n,(core,p,q)=>core.batch_findings(p,size,q,2*n))
    for(const pair of pairs)found.push([names[pair&7],labels[pair>>3]])
    return ordered?sort(found):found
  }
  function indexed(batch,ordered=true){return inspect(batch,ordered&&!batch.expected.length?1:0,null,ordered)}
  function merged(batch,restart){return inspect(batch,restart?2:1,restart)}
  function reconcile(batch,restart,index=indexed){
    validate(batch)
    const findings=index===indexed?indexed(batch):sort(index(batch))
    const audited=merged(batch,restart)
    if(findings.length!==audited.length||!findings.every((pair,i)=>
      Array.isArray(pair)&&pair.length===2&&pair[0]===audited[i][0]&&pair[1]===audited[i][1]))fail(24)
    return {state:findings.length?'review':'clean',expected:batch.expected.length,
      returned:batch.returned.length,findings}
  }
  return Object.freeze({maxBytes,parseCSV,decodeCSV,validate,indexed,merged,reconcile})
})
