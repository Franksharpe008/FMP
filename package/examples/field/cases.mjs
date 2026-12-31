// Frank Sharpe · MIT. By-construction labels, independent of the audit implementation.
export const plan=Object.freeze({
  presets:['shipping','sound','publishing'],
  stages:{calibration:[0,1,2,3,4,5],validation:[6,7,8,9,10,11],reserved:[12,13,14,15,16,17,18,19,20,21,22,23]},
  models:['qwen3:4b','pluely-liquid:2.6b'],
  seed:642173
})
function sampler(seed){
 let value=seed>>>0
 return n=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return Math.floor(value*n/4294967296)}
}
export function casesFor(kind,n,seed=plan.seed){
 const k=plan.presets.indexOf(kind)
 if(k<0||!Number.isSafeInteger(n)||n<0)throw Error('Unknown fixture')
 const pick=sampler(seed+Math.imul(n,15991)+k*20147)
 const size=5+pick(5)
 const expected=[],returned=[],issues=[]
 const issue=(code,id)=>issues.push([code,id])
 const rotate=pick(size)
 const batch=String(100+pick(800))
 const pattern=[
  [],['missing','duplicate'],['protected','wrong'],['unexpected','missing'],['stale'],['duplicate','stale','wrong'],
  ['stale','protected'],[],['duplicate','unexpected'],['wrong','missing'],['missing','stale','unexpected'],['protected','missing','duplicate'],
  ['wrong','stale'],['protected','duplicate','missing'],['unexpected'],[],['missing','stale'],['protected','unexpected'],
  ['duplicate'],['wrong','protected','unexpected'],['missing'],['stale','duplicate','missing'],['wrong'],[]
 ][n%24]
 const shuffle=rows=>{for(let i=rows.length-1;i>0;i--){const j=pick(i+1);[rows[i],rows[j]]=[rows[j],rows[i]]}}
 for(let j=0;j<size;j++){
  const mark=pattern.filter(p=>p!=='unexpected')[j]
  const id=['PK','Q','ED'][k]+batch+'-'+String((j+rotate)%size+1).padStart(2,'0')
  const run='R'+String(1+pick(80)).padStart(2,'0')
  const value=k===0?'Dock '+(1+pick(16)):k===1?(100+pick(220))+' ms':'Rev '+(1+pick(9))
  const keep=mark==='protected'||(!mark&&j===size-1)
  expected.push({id,run,value,keep})
  if(mark)issue(mark,id)
  if(mark==='missing')continue
  const row={id,run,value}
  if(mark==='stale')row.run='R0'
  if(mark==='wrong'||mark==='protected')row.value=['Dock 18','440 ms','Rev 0'][k]
  returned.push(row)
  if(mark==='duplicate')returned.push({...row})
 }
 if(pattern.includes('unexpected')){
  const id=expected[0].id.toLowerCase()
  returned.push({...returned[0],id});issue('unexpected',id)
 }
 shuffle(returned)
 return {batch:{expected,returned},issues:issues.sort(),kind,n}
}
export const request='Check a batch against expected records. Use exact case-sensitive IDs. For each missing expected ID flag missing. For an extra ID flag unexpected. Flag duplicate on repeated IDs. A single matched row with a different run is stale. For the same run but different value report protected if keep is true, otherwise wrong. Return JSON with a findings array of strings in the form code|id, one per problem. Empty array if clean.'
export const advice='Reconcile IDs in both directions first. Then compare run before value. Inspect held values separately. Check your list for omissions and extra findings.'
