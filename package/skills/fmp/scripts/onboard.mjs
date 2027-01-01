// Frank Sharpe · First Move Protocol · MIT
import fs from 'node:fs'
import checks from './batch.cjs'
import {reconcile} from './reconcile.mjs'
import {isDeepStrictEqual} from 'node:util'
import {memoryPolicy as check} from './memory-port.mjs'

const names=o=>o&&typeof o==='object'&&!Array.isArray(o)?Object.keys(o).map(k=>k.toWellFormed()):[]
const normalize=s=>s.length>128||/[\p{Cc}\p{Cf}]/u.test(s)?'':s.trim().toLowerCase().replace(/[-_ ]+/g,' ')
function need(ok,msg){if(!ok)throw Error(msg)}
function read(file){
 const stat=fs.statSync(file)
 need(stat.isFile()&&stat.size<=checks.maxBytes,'Expected a regular file up to 1 MiB')
 const bytes=fs.readFileSync(file)
 need(bytes.length<=checks.maxBytes,'Input changed during review')
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes)
}
export function onboard(args){
 need(args.length===2||args.length===4&&['--map','--template'].includes(args[2]),'Use two CSVs with optional --template or --map file')
 const approved=args[2]==='--map'
 const source=approved?JSON.parse(read(args[3])):null
 if(approved)need(isDeepStrictEqual(names(source).sort(),['expected','returned']),'Supply the reviewed map object only')
 const map={},batch={},ignored={},unresolved=[]
 for(const [n,side] of ['expected','returned'].entries()){
  batch[side]=checks.decodeCSV(read(args[n]),side,(headers,keys)=>{
   const m=source?.[side]
   const {indices,missing,ignored:other}=check(108,{side,names:headers.map(normalize),approved,
    layout:names(m),same:isDeepStrictEqual(headers,m?.headers),fields:names(m?.fields),
    positions:keys.map(k=>headers.indexOf(m?.fields?.[k]))})
   const fields=Object.fromEntries(keys.map((k,i)=>[k,headers[indices[i]]??null]))
   map[side]={headers,fields}
   ignored[side]=other.map(i=>headers[i])
   unresolved.push(...missing)
   if(approved)return indices
  })
 }
 if(args[2]==='--template')fs.writeFileSync(args[3],JSON.stringify(map,null,2)+'\n',{flag:'wx',mode:0o600})
 if(!approved){
  const {state,next}=check(108,{side:'proposal',pending:!!unresolved.length})
  return {state,map,ignored,unresolved,next}
 }
 return {...reconcile(batch),ignored,scope:'Only the mapped fields were checked.'}
}
