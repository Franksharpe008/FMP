import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const allow=['tests/check.py::Public::test_uses_zero']
const original={task:'cost',allow}
const src=`raise RuntimeError("never execute")
def test_other(): pass
class Public:
    @marker
    def test_uses_zero(self):
        assert value(0)==0
    def test_omitted(self):
        assert False
`
function setup(t){
 const d=fs.mkdtempSync(join(tmpdir(),'fmp-examples-')),file=join(d,'tests/check.py')
 fs.mkdirSync(join(d,'tests'));fs.writeFileSync(file,src)
 t.after(()=>fs.rmSync(d,{recursive:true,force:true}))
 return {file,run(input,verify=false,ok=true){
  const res=spawnSync(process.execPath,[cli,'dev','examples',...(verify?['--verify']:[])],{cwd:d,input:typeof input==='string'?input:JSON.stringify(input),encoding:'utf8'})
  if(!ok){assert.notEqual(res.status,0);assert.equal(res.stdout,'');return}
  assert.equal(res.status,0,res.stderr);return JSON.parse(res.stdout)
 }}
}
test('Only selected bodies and decorators are included without import or authorization',t=>{
 const {run}=setup(t)
 const prior=run(original)
 assert.equal(prior.items[0].example,'@marker\ndef test_uses_zero(self):\n    assert value(0)==0')
 assert.equal(prior.permission,false)
 assert.deepEqual(run({...original,prior},true),{matched:true,task:'cost',count:1,permission:false})
})
for(const cause of ['source','task','scope','replacement','authority','allowlist']){
 test('Example verification stops on changed '+cause,t=>{
  const {file,run}=setup(t)
  const prior=run(original),check={...original,prior}
  if(cause==='source')fs.writeFileSync(file,src+'\n# revised\n')
  if(cause==='scope')return setup(t).run(check,true,false)
  if(cause==='task')check.task='other'
  if(cause==='replacement')prior.items[0].example='wrong'
  if(cause==='authority')prior.permission=true
  if(cause==='allowlist')check.allow=['tests/check.py::test_other']
  run(check,true,false)
 })
}
test('Links, repeated fields, ambiguity and unapproved paths stop selection',t=>{
 const {run,file}=setup(t)
 for(const a of [[],[...allow,...allow],['tests/../hidden.py::test_x'],['tests/check.py::missing'],['tests/check.py::test_absent']])
  run({...original,allow:a},false,false)
 run('{"task":"a","task":"b","allow":[]}',false,false)
 fs.writeFileSync(file,src+src)
 run(original,false,false)
 fs.renameSync(file,file+'.prev');fs.symlinkSync(file+'.prev',file)
 run(original,false,false)
})
