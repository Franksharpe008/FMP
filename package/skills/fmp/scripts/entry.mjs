import {advise} from './advisor.mjs'
// FMP · Frank Sharpe · MIT
// Local metadata only. No prompt interpolation, file discovery, command execution or grants.
// Keep all names and signatures explicit. A suggested action is never a shell command to run.
export function search(input=''){return advise(11,input.trim().toLowerCase().replace(/^fmp\s+/,''),65536)}
export function suggest(input){return advise(2,input||'')}
export function hint(decision){return advise(41,JSON.stringify({decision}))}
export function nextStep(cmd,arg){return advise(13,cmd+' '+(arg??''))}
export function directory(args,asHelp=false){
  const {output,missing}=advise(43,JSON.stringify({args,asHelp}),131072)
  if(missing)process.exitCode=2
  return output
}
