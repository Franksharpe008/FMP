// First Motion Protocol · Frank Sharpe · MIT
import {advise} from './advisor.mjs'
export {need} from './advisor.mjs'
export function memoryPolicy(action,input,capacity){
 const result=advise(action,JSON.stringify(input),capacity)
 if(result?.error)throw Error(result.error)
 return result
}

// Check own fields before serialization can discard undefined values.
export const dict=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
export const exact=(x,keys)=>dict(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))
export const validAmount=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12
