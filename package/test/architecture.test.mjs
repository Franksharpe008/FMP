// Local, original FMP checks. No remote repos, models or data are required.
import {contracts,runCLI,checked,packagePath,readJSON} from './contracts.mjs'
import {improve} from '../skills/fmp/scripts/improve.mjs'
import {studio} from '../skills/fmp/scripts/studio.mjs'
import {comparator,originality,inspire,creativeContext} from '../skills/fmp/scripts/creative.mjs'
import {guide,principles} from '../skills/fmp/scripts/principles.mjs'
const source=n=>{
 if(!/^(?:[a-z0-9-]+|rounds\/[1-3]|evidence\/orbit-[a-z]+)$/.test(n))throw Error('Unknown example')
 return packagePath('examples/'+n+'.json')
}
const load=n=>readJSON(source(n))
contracts(26,()=>{
 const compare=comparator()
 return {
  cli:([op,...names])=>checked(runCLI([op,...names.map(source)])),read:load,guide:([signals,domain])=>guide(signals.join(' '),domain),
  detached:()=>{
   const all=principles(),saved=all[0].move
   all[0].move='unexpected'
   const unchanged=principles()[0].move===saved
   all[0].move=saved
   return unchanged
  },
  inspire,creativeContext,originality,stats:()=>compare.stats(),compare,
  studio:([x,r])=>studio(x,r),improve
 }
})
