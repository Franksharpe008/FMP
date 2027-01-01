// First Motion Protocol · Frank Sharpe · MIT
import {fixtureInput,isolated} from './contracts.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {current,freshness,sourceURL} from '../skills/fmp/scripts/current.mjs'
isolated(7,({cwd:tmp},id)=>{
 if(id===1)return {url:a=>sourceURL(...a)}
 const root=path.join(tmp,'repo')
 fs.mkdirSync(root)
 const adapter=path.join(root,'test.cjs'),redirects=[]
 let clock=Date.now(),version='v2',timer=0,offline=0,saved
 const fetch=async(url,opts)=>{
  redirects.push(opts.redirect)
  const reply=fixtureInput(7,JSON.stringify({version,cached:!!opts.headers['If-None-Match']}))
  if(reply.error)throw Error(reply.error)
  return new Response(reply.body,reply.options)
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
