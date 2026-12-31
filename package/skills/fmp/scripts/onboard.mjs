// Frank Sharpe · First Move Protocol · MIT
import fs from 'node:fs'
import checks from './batch.cjs'
import {reconcile} from './reconcile.mjs'
import {isDeepStrictEqual} from 'node:util'

const aliases={
 id:['id','sku','order id','invoice id','job id','shipment id','item id','record id','ticket id','work order','line id'],
 run:['run','run id','revision','version','batch id','attempt','export version','revision id'],
 value:['value','amount','price','unit price','total','quantity','status','destination','result','invoice total'],
 keep:['keep','protected','locked','price locked','exception','protected price']
}
const normalize=s=>s.trim().toLowerCase().replace(/[-_ ]+/g,' ')
function need(ok,msg){if(!ok)throw Error(msg)}
function read(file){
 const stat=fs.statSync(file)
 need(stat.isFile()&&stat.size<=checks.maxBytes,'Expected a regular file up to 1 MiB')
 const bytes=fs.readFileSync(file)
 need(bytes.length<=checks.maxBytes,'Input changed during review')
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes)
}
function exactKeys(o,keys){
 return !!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
}
export function onboard(args){
 need(args.length===2||args.length===4&&['--map','--template'].includes(args[2]),'Use two CSVs with optional --template or --map file')
 const approved=args[2]==='--map'
 const source=approved?JSON.parse(read(args[3])):null
 if(approved)need(exactKeys(source,['expected','returned']),'Supply the reviewed map object only')
 const map={},batch={},ignored={},unresolved=[]
 for(const [n,side] of ['expected','returned'].entries()){
  batch[side]=checks.decodeCSV(read(args[n]),side,(headers,keys)=>{
   const names=headers.map(normalize)
   need(new Set(names).size===names.length&&names.every(Boolean)&&headers.every(h=>h.length<=128&&!/[\p{Cc}\p{Cf}]/u.test(h)),side+' has duplicate, empty or unsupported headers')
   const fields={}
   if(approved){
    const m=source[side]
    need(exactKeys(m,['headers','fields'])&&isDeepStrictEqual(headers,m.headers),side+' headers changed. Create a new proposal.')
    need(exactKeys(m.fields,keys),'Review the required fields for '+side)
    for(const k of keys){
     need(headers.includes(m.fields[k]),'Missing mapped column for '+side+'.'+k)
     fields[k]=m.fields[k]
    }
    need(new Set(Object.values(fields)).size===keys.length,'Do not reuse a column')
   }else{
    for(const k of keys){
     const candidates=headers.filter((h,i)=>aliases[k].includes(names[i]))
     fields[k]=candidates.length===1?candidates[0]:null
     if(!fields[k])unresolved.push(side+'.'+k)
    }
   }
   map[side]={headers,fields}
   ignored[side]=headers.filter(h=>!Object.values(fields).includes(h))
   if(approved)return keys.map(k=>headers.indexOf(fields[k]))
  })
 }
 if(args[2]==='--template')fs.writeFileSync(args[3],JSON.stringify(map,null,2)+'\n',{flag:'wx',mode:0o600})
 if(!approved)return {state:unresolved.length?'needs-mapping':'review-map',map,ignored,unresolved,
   next:'Confirm field meanings and ignored columns. Save only the map object, filling missing fields with exact header names. Rerun with --map. No records have been accepted.'}
 return {...reconcile(batch),ignored,scope:'Only the mapped fields were checked.'}
}
