// First Motion Protocol · Frank Sharpe · MIT
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
export function companion(command,args){
 const target=command==='roll-call'?'roll-call/scripts/roll_call.py':'scratch-that/scripts/check.py'
 const file=fileURLToPath(new URL('../companions/'+target,import.meta.url))
 const runner=process.env.FMP_PYTHON||'python3'
 const flags=['-X',(command==='roll-call'?'fmp_roll=':'fmp_scratch=')+process.execPath]
 const r=spawnSync(runner,['-B',...flags,file,...args],{stdio:'inherit',shell:false,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}})
 if(r.error||r.signal)throw Error('Python companion unavailable or interrupted. Check Python 3.10+ and the companion requirements.')
 return r.status
}
