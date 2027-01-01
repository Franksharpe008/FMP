import {execFileSync} from 'node:child_process'
execFileSync(process.env.BLOOD||'blood',['run','motion.main','--','compare'],{cwd:new URL('../website/',import.meta.url),stdio:'inherit'})
