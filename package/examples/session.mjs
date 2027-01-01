// One isolated home per series. Child processes share only that series' history.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

export async function session(prefix,run){
 if(!/^fmp-[a-z]+-$/.test(prefix))throw Error('Invalid session prefix')
 const cwd=mkdtempSync(join(tmpdir(),prefix))
 try{return await run(cwd)}
 finally{rmSync(cwd,{recursive:true,force:true})}
}
export function child(cwd,script,args,timeout,scope,input){
 const env={...process.env,FMP_HOME:cwd,...scope}
 return execFileSync(process.execPath,[fileURLToPath(script),...args],{env,cwd,timeout,encoding:'utf8',input})
}
