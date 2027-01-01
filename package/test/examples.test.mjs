// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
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
 return {file,run(input,verify=false){
  const res=spawnSync(process.execPath,[cli,'dev','examples',...(verify?['--verify']:[])],{cwd:d,input:typeof input==='string'?input:JSON.stringify(input),encoding:'utf8'})
  return {status:res.status,stdout:res.stdout}
 }}
}
contracts(70,[
 "Only selected bodies and decorators are included without import or authorization",
 ...['source','task','scope','replacement','authority','allowlist'].map(c=>'Example verification stops on changed '+c),
 "Links, repeated fields, ambiguity and unapproved paths stop selection"
],t=>{
 const {run,file}=setup(t)
 return {
  select:x=>run(x),verify:x=>run(x,true),other:x=>setup(t).run(x,true),
  expected:()=>'@marker\ndef test_uses_zero(self):\n    assert value(0)==0',
  revise:()=>fs.writeFileSync(file,src+'\n# revised\n')??null,
  repeat:()=>fs.writeFileSync(file,src+src)??null,
  link:()=>{fs.renameSync(file,file+'.prev');fs.symlinkSync(file+'.prev',file);return null}
 }
})
