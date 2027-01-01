// First Motion Protocol · Frank Sharpe · MIT
import {shopCall,measure} from './advisor.mjs'

export const gains=data=>measure(9,data,Array.isArray(data?.observations)?data.observations:[])

export function gainsForTrial({id:scope,cases,fresh}){
  if(!fresh||cases[0].runs.length<3||cases.length<3)return shopCall(13,'null')
  const all=[...cases,fresh].map(({id,input,expected,runs})=>({id,input,expected,
    runs:runs.map(({before,after,beforeMs,afterMs})=>({before,after,beforeMs,afterMs}))}))
  return measure(13,{scope,cases:all},all.flatMap(x=>x.runs))
}
