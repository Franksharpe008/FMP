// Repeatable differential checks against labels generated without either checker.
// No disk writes, model calls or network traffic.
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {reconcile,parseCSV} from '../../skills/fmp/scripts/reconcile.mjs'
import browser from '../../skills/fmp/scripts/batch.cjs'
const rounds=Number(process.argv[2]||1),interval=Number(process.argv[3]||0)
if(!Number.isInteger(rounds)||rounds<1||rounds>200||!Number.isInteger(interval)||interval<0||interval>60) throw Error('Use 1–200 rounds with a 0–60 second interval')
const cells=['__proto__','constructor','A','a','α','001','01','1','東京','café','café','"a,b"','💡',' x ','<b>','+1','=1+1']
function factory(seed){
  let x=seed>>>0
  const next=n=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%n}
  const str=()=>cells[next(cells.length)]
  return function sample(size){
    const expected=[],returned=[],truth=[]
    for(let i=0;i<size;i++){
      const id=i+'|'+str(),run=str(),value=str()+(next(7)===0?'\n"line"':'')
      const row={id,run,value},keep=!!next(2)
      expected.push({...row,keep})
      switch(next(11)){
        case 0:truth.push(['missing',id]);break
        case 1:truth.push(['stale',id]);returned.push({...row,run:run+'-old',value:'x'});break
        case 2:truth.push(['duplicate',id]);returned.push({...row,run:'old'},row,{...row,value:'new'});break
        case 3:truth.push([keep?'protected':'wrong',id]);returned.push({...row,value:value+'!'});break
        case 4:{
          const other={...row,id:'!'+id}
          truth.push(['unexpected',other.id]);returned.push(other,row)
          if(next(2)){truth.push(['duplicate',other.id]);returned.push(other)}
          break
        }
        default:returned.push(row)
      }
    }
    for(let j=returned.length-1;j>0;j--){const i=next(j+1);[returned[i],returned[j]]=[returned[j],returned[i]]}
    return {expected,returned,truth}
  }
}
function csv(rows,header){
  return [header,...rows.map(row=>Object.values(row).map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','))].join('\r\n')
}
const key=rows=>rows.map(row=>JSON.stringify(row)).sort()
const t=performance.now()
for(let round=0;round<rounds;round++){
  const seed=91735317+round*8459
  const make=factory(seed)
  let records=0,findings=0
  for(let i=0;i<101;i++){
    const {expected,returned,truth}=make(i===100?4800:1+(i*43+round*7)%101)
    const fresh={expected:parseCSV(csv(expected,'id,run,value,keep'),'expected'),returned:parseCSV(csv(returned,'id,run,value'),'returned')}
    assert.deepEqual(fresh,{expected,returned})
    assert.deepEqual(key(reconcile(fresh).findings),key(truth))
    assert.deepEqual(key(browser.reconcile(fresh).findings),key(truth))
    records+=expected.length;findings+=truth.length
  }
  console.log(JSON.stringify({round,seed,batches:101,records,findings,elapsedMs:performance.now()-t}))
  if(round+1<rounds)await wait(Math.max(0,t+interval*1000*(round+1)-performance.now()))
}
