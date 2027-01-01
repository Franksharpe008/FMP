// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {transform} from '../skills/fmp/scripts/discovery.mjs'
const cli=resolve('skills/fmp/scripts/fmp.mjs')
const fixture=name=>JSON.parse(readFileSync('examples/discovery/'+name+'.json'))
const spec=fixture('labels'),extension=fixture('extension')
const sample={family:spec.family,version:'v1',input:['ABC ', 'AbC','',' z'],expected:['abc','z']}
const source='first'
function session(t){
 const root=mkdtempSync(join(tmpdir(),'method-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const run=(cmd,body,model=source,extra={},error=false)=>{
  const options={env:{...process.env,FMP_PERSON:'synthetic',FMP_PROJECT:'lab',FMP_PROFILE:model,FMP_HOME:root,...extra},cwd:root,input:typeof body==='string'?body:JSON.stringify(body),encoding:'utf8',timeout:6000}
  const args=[cli,...cmd.split(' ')]
  if(error){
   const out=spawnSync(process.execPath,args,options);assert.notEqual(out.status,0);return out.stderr
  }
  const out=execFileSync(process.execPath,args,options)
  return cmd==='prepare'?out:JSON.parse(out)
 }
 return {run,root}
}
contracts(72,t=>{
 const {run}=session(t)
 return {
  spec:()=>spec,sample:()=>sample,run:a=>run(...a),
  delay:ms=>new Promise(done=>setTimeout(()=>done(null),ms))
 }
})

contracts(23,t=>{
 const {run,root}=session(t)
 const files=()=>readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.json'))
 let original
 return {
  spec:()=>spec,sample:()=>sample,extension:()=>extension,
  transform:a=>transform(...a),run:a=>run(...a),
  stored:()=>files().map(n=>readFileSync(join(root,n),'utf8')).join(''),
  locate:()=>{original=join(root,files()[0]);return null},
  remove:()=>rmSync(original)??null
 }
})
