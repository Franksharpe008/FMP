import {advise} from './advisor.mjs'
// FMP · Frank Sharpe · MIT. Shared creative vocabulary for hooks, routing and inspiration.
export function classify(text){
  const {domain,question,verification}=advise(18,text)
  return [domain,null,question,verification]
}
export function skipEntry(text){return advise(0,text)}
export function creativeIntent(text){return advise(3,text)}
export const creativeTokens=creativeIntent
