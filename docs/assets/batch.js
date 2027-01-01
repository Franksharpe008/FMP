// First Motion Protocol · Frank Sharpe · MIT
// Identical in the browser and Node. It cannot read a file or contact a service.
;(function (root, factory) {
  const api = factory()
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.FMPBatch = api
})(globalThis, () => {
  'use strict'
  const requireThat = (ok, msg) => { if (!ok) throw Error(msg) }
  const columns = {expected:['id','run','value','keep'], returned:['id','run','value']}
  const limit = 10000
  const maxBytes = 1048576
  const order = (a,b) => a < b ? -1 : a > b ? 1 : 0
  const sort = pairs => pairs.sort((a,b) => order(a[0],b[0]) || order(a[1],b[1]))
  const field = text => typeof text === 'string' && text.length <= 512 && text.trim() &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(text) &&
    !/[\ud800-\udfff]/u.test(text)
  function validateRows(rows,side) {
    const names=columns[side]
    const seen=new Set()
    requireThat(Array.isArray(rows) && rows.length<=limit, 'Use up to 10,000 '+side+' rows.')
    if(side==='expected')requireThat(rows.length, 'Expected needs at least one data row.')
    for(const [i,row] of rows.entries()){
      const at=side+' record '+(i+1)
      requireThat(row && typeof row==='object' && !Array.isArray(row) &&
        Object.keys(row).length===names.length && names.every(k=>Object.hasOwn(row,k)),
        at+' must have '+names.join(', ')+'.')
      for(const k of ['id','run','value']){
        requireThat(field(row[k]),at+' needs a nonblank text '+k+' (up to 512 characters).')
        if(k!=='value')requireThat(!/[\r\n\t]/.test(row[k]),at+' needs a single-line '+k+'.')
      }
      if(side==='expected'){
        requireThat(typeof row.keep==='boolean',at+' needs true or false for keep.')
        requireThat(!seen.has(row.id),at+' repeats an expected ID. Supply one reference per ID.')
        seen.add(row.id)
      }
    }
    return rows
  }
  function validate(batch) {
    requireThat(batch && Object.keys(batch).length===2 && Object.hasOwn(batch,'expected') &&
      Object.hasOwn(batch,'returned'),'Supply just expected and returned arrays.')
    for(const side of Object.keys(columns))validateRows(batch[side],side)
  }

  // One allocation for input and output. Copy both before returning to a callback.
  function transfer(input,count,run,copy=false){
    const core=typeof module==='object'&&module.exports?require('./core.cjs'):globalThis.fmpCsvEngine()
    const offset=(input.byteLength+3)&~3,size=Math.max(16,offset+count*4)
    const src=core.blood_alloc(size,16)>>>0
    requireThat(src,'Unable to allocate record offsets')
    try{
      new input.constructor(core.memory.buffer,src,input.length).set(input)
      const dst=src+offset,n=run(core,src,dst)
      if(copy)input.set(new Uint8Array(core.memory.buffer,src,input.length))
      return new Int32Array(core.memory.buffer,dst,n).slice()
    }finally{core.blood_free(src,size)}
  }
  function scan(bytes,side,width){
    const n=bytes.length,cap=Math.min(n+1,width*10001)
    return transfer(bytes,cap,(core,p,q)=>{
      const count=core.batch_csv(p,n,width,q,cap)
      if(count>0)return count
      const why=['Invalid file.','Unclosed quote.','Use up to 10,000 rows.','Too many columns.',
        'Column count differs from the header.','Unexpected text after a closing quote.',
        'Unexpected quote.','A field exceeds 512 characters.','Start with '+columns[side].join(',')+'.',
        'Use true or false for keep.']
      throw Error(side+' CSV record '+Math.floor(-count/16)+'. '+(why[-count%16]||why[0]))
    },true)
  }
  function parseCSV(text,side){return decodeCSV(text,side)}
  function decodeCSV(text,side,select){
    requireThat(Object.hasOwn(columns,side),'Choose expected or returned.')
    const keys=columns[side]
    requireThat(typeof text==='string'&&text.length<=maxBytes,side+' CSV exceeds 1 MiB.')
    requireThat(!/[\ud800-\udfff]/u.test(text),'Invalid CSV text.')
    const encoded=new TextEncoder().encode(text)
    requireThat(encoded.length<=maxBytes,side+' CSV exceeds 1 MiB.')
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
          requireThat(!select||['true','false'].includes(fields[3]),side+' CSV record '+(rows.length+2)+'. Use true or false for keep.')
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
      requireThat(core.batch_call(mode,p,at,expected.length,q,size,q+size*4,scratch)===0,'Invalid record index')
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
      requireThat(Array.isArray(checks)&&checks.length===matches.length,'Run check incomplete.')
      for(const [i,k] of matches.entries()){
        requireThat(typeof checks[i]==='boolean','Run check unavailable.')
        if(checks[i])flags[k]=2
      }
    }
    const names=['missing','stale','protected','wrong','duplicate','unexpected'],found=[]
    for(let i=0;i<n;i++)if(flags[i])for(let k=0;k<names.length;k++)
      if(flags[i]&(1<<k))found.push([names[k],labels[i]])
    return ordered?sort(found):found
  }
  function indexed(batch,ordered=true){return inspect(batch,ordered&&!batch.expected.length?1:0,null,ordered)}
  function merged(batch,restart){return inspect(batch,restart?2:1,restart)}
  function reconcile(batch,restart,index=indexed){
    validate(batch)
    const findings=index===indexed?indexed(batch):sort(index(batch))
    // Compare the exact sorted pairs directly. Serializing two complete reports
    // adds a second allocation proportional to the length of the customer IDs.
    const audited=merged(batch,restart)
    requireThat(findings.length===audited.length&&findings.every((pair,i)=>
      Array.isArray(pair)&&pair.length===2&&pair[0]===audited[i][0]&&pair[1]===audited[i][1]),
      'Independent checks disagree. Review the source before proceeding.')
    return {state:findings.length?'review':'clean',expected:batch.expected.length,
      returned:batch.returned.length,findings}
  }
  return Object.freeze({maxBytes,parseCSV,decodeCSV,validate,indexed,merged,reconcile})
})
