// First Motion Protocol · Frank Sharpe · MIT
// Validate transport losslessness. The same Blood functions run every mode.
import {shopCall} from './advisor.mjs'
import {isDeepStrictEqual} from 'node:util'
function plan(mode, request){
  const wire=JSON.stringify(request)
  if(!wire||!isDeepStrictEqual(request,JSON.parse(wire)))throw Error('Expected plain JSON scheduling facts')
  return shopCall(mode,wire)
}
export const shop=data=>plan(0,data)
export const reviseShop=data=>plan(1,data)
export const reviewShop=data=>plan(2,data)
export const verifyShop=data=>plan(3,data)
export const verifyRevision=data=>plan(4,data)
export const verifyReview=data=>plan(5,data)
