// First Motion Protocol · Frank Sharpe · MIT
import {advise,need} from './advisor.mjs'
export {need}
export function memoryPolicy(action,input,capacity){
 const result=advise(action,JSON.stringify(input),capacity)
 if(result?.error)throw Error(result.error)
 return result
}

// Check own fields before serialization can discard undefined values.
export const dict=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
export const exact=(x,keys)=>dict(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))
export const validAmount=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12

// Inspect the original object before a serializer can hide a property.
let forms
export const form=kind=>(forms??=memoryPolicy(880,null))[kind]
export function admit(kind,x){
 const {fields,failure,sorted,subset,raw}=form(kind)
 need(raw||dict(x),failure)
 if(sorted.length)need(sorted.includes(Object.keys(x||{}).sort().join(' ')),failure)
 else if(subset)need(Object.keys(x).every(k=>fields.includes(k)),failure)
 else need(exact(x,fields),failure)
}
