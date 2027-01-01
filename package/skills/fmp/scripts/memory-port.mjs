// First Motion Protocol · Frank Sharpe · MIT
import {advise} from './advisor.mjs'
export function memoryPolicy(action,input){
 const result=advise(action,JSON.stringify(input))
 if(result.error)throw Error(result.error)
 return result
}
