// First Motion Protocol · Frank Sharpe · MIT
import {isolated,runCLI} from './contracts.mjs'
import fs from 'node:fs'
import {join} from 'node:path'
const src=`raise RuntimeError("never execute")
def test_other(): pass
class Public:
    @marker
    def test_uses_zero(self):
        assert value(0)==0
    def test_omitted(self):
        assert False
`
function setup(d){
 const file=join(d,'tests/check.py')
 fs.mkdirSync(join(d,'tests'));fs.writeFileSync(file,src)
 return {file,run(input,verify=false){
  return runCLI(['dev','examples',...(verify?['--verify']:[])],typeof input==='string'?input:JSON.stringify(input),{cwd:d})
 }}
}
isolated(70,({cwd,open})=>{
 const {run,file}=setup(cwd)
 return {
  select:x=>run(x),verify:x=>run(x,true),other:x=>setup(open()).run(x,true),
  expected:()=>'@marker\ndef test_uses_zero(self):\n    assert value(0)==0',
  revise:()=>fs.writeFileSync(file,src+'\n# revised\n')??null,
  repeat:()=>fs.writeFileSync(file,src+src)??null,
  link:()=>{fs.renameSync(file,file+'.prev');fs.symlinkSync(file+'.prev',file);return null}
 }
})
