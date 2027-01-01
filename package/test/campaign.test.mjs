import {isolated,cli} from './contracts.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync,spawn} from 'node:child_process'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'
import {improve} from '../skills/fmp/scripts/dev-improve.mjs'
const scope={model:'a',version:'v1',environment:'qa',project:'x',evaluator:'e'}
function fixture({cwd:dir}){
 const project=path.join(dir,'project')
 fs.mkdirSync(project)
 execFileSync('git',['init','-q'],{cwd:project})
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
isolated(36,fixture)
