import {contracts} from './contracts.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync,spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'
import {improve} from '../skills/fmp/scripts/dev-improve.mjs'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const scope={model:'a',version:'v1',environment:'qa',project:'x',evaluator:'e'}
function fixture(t){
 const dir=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'fmp-coach-')))
 const project=path.join(dir,'project')
 fs.mkdirSync(project)
 execFileSync('git',['init','-q'],{cwd:project})
 const saved=process.env.FMP_HOME
 process.env.FMP_HOME=path.join(dir,'private')
 t.after(()=>{if(saved===undefined)delete process.env.FMP_HOME;else process.env.FMP_HOME=saved;fs.rmSync(dir,{force:true,recursive:true})})
 const attempt=body=>new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[cli,'dev','improve','record'],{cwd:project,stdio:['pipe','ignore','ignore']})
  child.once('error',reject);child.on('close',resolve)
  child.stdin.end(JSON.stringify({scope,...body}))
 })
 return {
  stamp,scope:()=>scope,
  send:({op,body})=>improve(op,{scope,...body},project),
  cli:({op,body})=>JSON.parse(execFileSync(process.execPath,[cli,'dev','improve',op],{cwd:project,input:JSON.stringify({scope,...body})})),
  race:body=>Promise.all([attempt(body),attempt(body)])
 }
}
contracts(36,[
 "fresh process resumes and stale commands cannot overwrite a round",
 "hold partial evidence or wrong order and separate recoveries",
 "a verified winner becomes the floor and reserved cases cannot be reused",
 "unverified changes only inform a new trial",
 "halt and retain prior work after interrupted",
 "halt and retain prior work after stale",
 "two concurrent writers cannot both record"
],fixture)
