import {execFileSync} from 'node:child_process'
execFileSync(process.env.BLOOD||'blood',['run','forge.main','--','build'],{cwd:new URL('../forge/',import.meta.url),stdio:'inherit'})
