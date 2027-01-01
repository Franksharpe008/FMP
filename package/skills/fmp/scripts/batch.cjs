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

// Blood scans the same bytes on the command line and in the browser.
  // Copy offsets before calling any user-supplied column mapper.
  function scan(bytes,side,width){
    const core=typeof module==='object'&&module.exports?require('./core.cjs'):globalThis.fmpCsvEngine()
    const n=bytes.length,capacity=Math.min(n+1,width*10001)
    const size=Math.max(n,16),outSize=Math.max(16,capacity*4)
    const src=core.blood_alloc(size,16)>>>0
    requireThat(src,'Unable to allocate CSV input')
    try{
      const dst=core.blood_alloc(outSize,16)>>>0
      requireThat(dst,'Unable to allocate record offsets')
      try{
        new Uint8Array(core.memory.buffer,src,n).set(bytes)
        const count=core.csv_fields(src,n,width,dst,capacity)
        if(count<1){
          const why=['Invalid file.','Unclosed quote.','Use up to 10,000 rows.','Too many columns.',
            'Column count differs from the header.','Unexpected text after a closing quote.',
            'Unexpected quote.','A field exceeds 512 characters.']
          throw Error(side+' CSV record '+Math.floor(-count/16)+'. '+(why[-count%16]||why[0]))
        }
        return new Int32Array(core.memory.buffer,dst,count).slice()
      }finally{core.blood_free(dst,outSize)}
    }finally{core.blood_free(src,size)}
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
      const mark=Math.abs(code),stop=(mark>>1)-1
      fields.push(mark&1?decoder.decode(bytes.subarray(start+1,stop-1)).replaceAll('""','"'):
        decoder.decode(bytes.subarray(start,stop)))
      start=stop+1
      if(code>0)continue
      if(bytes[stop]===13&&bytes[start]===10)start++
      if(header){
        if(select)indices=select(fields.slice(),keys.slice())
        else requireThat(fields.length===keys.length&&keys.every((k,i)=>k===fields[i]),side+' CSV record 1. Start with '+keys.join(',')+'.')
        header=false
      }else if(select&&!indices)rows.push(null)
      else{
        if(indices)fields=indices.map(i=>fields[i])
        if(keys.length===4){
          requireThat(['true','false'].includes(fields[3]),side+' CSV record '+(rows.length+2)+'. Use true or false for keep.')
          fields[3]=fields[3]==='true'
        }
        rows.push(Object.fromEntries(keys.map((k,i)=>[k,fields[i]])))
      }
      fields=[]
    }
    return select&&!indices?rows.length:validateRows(rows,side)
  }
  function indexed({expected,returned}){
    const byId=new Map(),found=[]
    for(const row of returned)byId.set(row.id,byId.has(row.id)?null:row)
    for(const [id,row] of byId)if(!row)found.push(['duplicate',id])
    for(const wanted of expected){
      const {id}=wanted,got=byId.get(id)
      byId.delete(id)
      if(got===undefined)found.push(['missing',id])
      else if(got){
        if(got.run!==wanted.run)found.push(['stale',id])
        else if(got.value!==wanted.value)found.push([wanted.keep?'protected':'wrong',id])
      }
    }
    for(const id of byId.keys())found.push(['unexpected',id])
    return sort(found)
  }
  // Separate sorted merge. The CLI supplies Blood's exact run comparison here.
  function merged({expected,returned},restart){
    const cmp=(a,b)=>order(a.id,b.id)
    const left=expected.slice().sort(cmp),right=returned.slice().sort(cmp)
    const findings=[],matches=[]
    let i=0,j=0
    while(i<left.length||j<right.length){
      if(j===right.length || (i<left.length && cmp(left[i],right[j])<0)){
        findings.push(['missing',left[i++].id]);continue
      }
      const row=right[j],first=j++
      while(j<right.length&&right[j].id===row.id)j++
      if(j-first>1)findings.push(['duplicate',row.id])
      if(i===left.length||left[i].id!==row.id)findings.push(['unexpected',row.id])
      else{
        if(j-first===1)matches.push([left[i],row])
        i++
      }
    }
    const flags = matches.length && restart
      ? restart(matches.map(([a,b])=>[a.id,a.run,b.id,b.run]))
      : matches.map(([a,b])=>a.run!==b.run)
    requireThat(Array.isArray(flags) && flags.length===matches.length,'Run check incomplete.')
    for(const [idx,[a,b]] of matches.entries()){
      requireThat(typeof flags[idx]==='boolean','Run check unavailable.')
      if(flags[idx])findings.push(['stale',b.id])
      else if(a.value!==b.value)findings.push([a.keep?'protected':'wrong',b.id])
    }
    return sort(findings)
  }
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
