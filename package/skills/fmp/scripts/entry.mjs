import {advise} from './advisor.mjs'
// FMP · Frank Sharpe · MIT
// Local metadata only. No prompt interpolation, file discovery, command execution or grants.
// Keep all names and signatures explicit. A suggested action is never a shell command to run.
export function search(input=''){return advise(11,input.trim().toLowerCase().replace(/^fmp\s+/,''),65536)}
export function suggest(input){return advise(2,input||'')}
export function hint(decision){
  if(decision.inspiration)return decision.inspiration.cue
  const {choice,options}=decision
  if(choice)return 'FMP suggestion only — '+choice.usage+' · '+choice.guide+'. Check scope and permission.'
  if(options.length)return 'FMP possible topics — '+options.map(o=>o.name).join(', ')+'. Confirm the intended task first.'
  return ''
}
export function nextStep(cmd,arg){return advise(13,cmd+' '+(arg??''))}
export function directory(args,asHelp=false){
  const json=args.includes('--json')
  const query=args.filter(x=>x!=='--json').join(' ').trim()
  if(asHelp){
    const exact=advise(12,query)
    if(exact)return exact
  }
  const rows=search(query)
  if(!rows.length)process.exitCode=2
  if(json)return JSON.stringify(rows,null,2)
  return rows.length?rows.map(r=>r.usage+'  —  '+r.purpose+'  ['+r.guide+']').join('\n'):'No matching capability. Try a shorter keyword or fmp find.'
}
