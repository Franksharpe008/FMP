import {execFileSync} from 'node:child_process'
execFileSync(process.env.BLOOD||'blood',['run','forge.main','--','manifest'],{cwd:new URL('../package/forge/',import.meta.url),stdio:'inherit'})
