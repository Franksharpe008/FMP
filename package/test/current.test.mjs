// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {current,freshness,sourceURL} from '../skills/fmp/scripts/current.mjs'
contracts(7,[
 "checks are opt-in, cached, conditional and fail closed when the source is unreachable",
 "only public metadata endpoints are allowed",
 "a candidate must earn a verified gain on the registered inputs before selection",
 "entry refresh checks at most one watch, skips fresh data and backs off on failures",
 "new release invalidates a previously registered test plan"
],(t,id)=>{
 if(id===1)return {url:a=>sourceURL(...a)}
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fmp-watch-'))
 const root=path.join(tmp,'repo'),before=process.env.FMP_HOME
 fs.mkdirSync(root);process.env.FMP_HOME=path.join(tmp,'private')
 t.after(()=>{if(before)process.env.FMP_HOME=before;else delete process.env.FMP_HOME;fs.rmSync(tmp,{force:true,recursive:true})})
 const adapter=path.join(root,'test.cjs'),redirects=[]
 let clock=Date.now(),version='v2',timer=0,offline=0,saved
 const fetch=async(url,opts)=>{
  redirects.push(opts.redirect)
  if(version==='fail')throw Error('private')
  const status=opts.headers['If-None-Match']&&version==='cache'?304:200
  return new Response(status===304?null:JSON.stringify({tag_name:version,body:'untrusted release body'}),{status,headers:{etag:'"v2"'}})
 }
 // Executed by the real comparison subprocess. The changed file must invalidate its receipt.
 const write=body=>fs.writeFileSync(adapter,"const {input,version}=JSON.parse(require('node:fs').readFileSync(0));"+body)??null
 return {
  go:([args,x={}])=>current(args,x,root,{fetch,now:()=>clock,timer:()=>++timer}),
  entry:()=>current(['refresh'],{},root,{entry:true,now:Date.now,fetch:async()=>{offline++;throw Error('offline')}}),
  freshness:()=>freshness(root),redirects:()=>redirects,offline:()=>offline,
  tick:ms=>clock+=ms,version:v=>version=v,adapter:()=>[process.execPath,adapter],
  regression:()=>write("console.log(JSON.stringify(version==='v2'&&input===4?0:input*input))"),
  gain:()=>write("console.log(JSON.stringify(version==='v2'?input*input:0))"),
  save:()=>{saved=fs.readFileSync(adapter);return null},
  change:()=>write("console.log('0')"),restore:()=>fs.writeFileSync(adapter,saved)??null
 }
})
