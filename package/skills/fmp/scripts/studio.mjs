// First Motion Protocol · Frank Sharpe · MIT
import {stableJSON,profile} from './engine.mjs'
import {originality} from './creative.mjs'
import {shopCall} from './advisor.mjs'

// Retain existing canonical byte identities, including host Unicode and
// number normalization. Always derive the screen here from the actual plan.
export function studio(plan,observations=[]){
  const {project,attempt,checks,environment,directions}=plan
  const scope=stableJSON({project,attempt,scope:profile(plan.profile),environment,checks,brief:plan.brief,
    locked:plan.locked??[],required:plan.required??{},references:plan.references??[]})
  const screen=originality(plan).rows
  const versions=directions.map(d=>stableJSON(d))
  return shopCall(10,JSON.stringify({scope,directions:versions,screen,observations}))
}
