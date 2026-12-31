import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const check=body=>execFileSync('python3',['-B','-c',`from trace_origin import route
o=dict(file='core.py',owner='Logic.cost',line=5)
p=dict(input='12',output='0',expected='12',control='0 stays 0')
def refuse(proof,menu=['core.py']):
    try:route(o,proof,menu)
    except ValueError:return
    raise AssertionError('bad route accepted')
`+body],{cwd})
test('trace diagnosis selects the observed file after menu order changes',()=>check(`
for files in [['one.py','core.py'],['core.py','other.py']]:
    r=route(o,p,files)
    assert r['files']==[files.index('core.py')+1] and r['symbols']==['Logic.cost']
    assert 'core.py:Logic.cost' in r['cause'] and r['contrast']==p['control']
`))
test('reject missing, ambiguous and unchanged observations',()=>check(`
for menu in [[],['core.py','core.py'],['different.py']]:refuse(p,menu)
for change in [dict(input='0'),dict(control='12'),dict(output=''),dict(output='x'*301),dict(expected=42),dict(key='x')]:refuse(dict(p,**change))
refuse({})
`))
