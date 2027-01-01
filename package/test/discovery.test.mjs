// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import test from 'node:test'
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
const source='first',target='second'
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
test('bounded background discovery, challenge and closed-project stop',async t=>{
 const {run}=session(t)
 const job=run('research',spec)
 let r
 for(let i=0;i<40;i++){
   await new Promise(ok=>setTimeout(ok,50))
   r=run('status '+job.job,{})
   if(r.state!=='queued')break
 }
 assert.equal(r.state,'finished')
 assert.equal(r.result.stored,true)
 assert.equal(run('challenge',{...sample,checks:['keep-count']}).passed,false)
 run('status '+job.job,{},target,{},true)
 run('checkpoint',{previous:null,data:{state:'satisfied',goal:'organize',last:'done',next:'none'}})
 assert.match(run('discover',spec,source,{},true),/satisfied/)
})

contracts(23,[
 "synthesize a method, find an open edge case after success and seed a later revision",
 "no arbitrary operations, repeated inputs, holdout leakage or property violations",
 "a passing but redundant baseline can be simplified without a speed claim",
 "independent profile trial, no automatic trust, immediate retirement on a fresh miss",
 "revised confirmed preferences invalidate reuse and constrain new search",
 "an unseen correction withdraws the old program and relearns with new controls",
 "an explicit prior can guide normal discovery without running a second comparison",
 "a fresh counterexample on the original stops its imported copy",
 "an imported method pauses when its source disappears, even across a new CLI process",
 "a missing transfer source is reported before invalid property names"
],t=>{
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
