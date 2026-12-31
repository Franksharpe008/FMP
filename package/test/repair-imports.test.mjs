import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const run=s=>execFileSync('python3',['-B','-c','from owner_graph import imported_owners as follow\n'+s],{cwd})
test('import navigation follows aliases, including relative and function-local bindings',()=>run(String.raw`
a={'p/front.py':'def show():\n    from .math import foo as bar\n    return bar()\n','p/math.py':'def foo(): return 2'}
assert follow(a,['p/front.py'],['bar'])==[('p/math.py',['foo'])]
assert follow(a,['p/front.py'],['foo'])==[]
assert not follow(a,['p/front.py','p/math.py'],['bar'])
`))
test('ambiguous, external and unapproved imports cannot expand repair scope',()=>run(String.raw`
a={'p/front.py':'from .math import foo','p/math.py':'def foo(): return 2'}
for extra in ({'p/math/__init__.py':a['p/math.py']},{'p/math.py':'def foo(): pass\ndef foo(): pass'},{'p/front.py':'from .math import foo\nfrom .other import foo'},{'p/front.py':'from ..math import foo'},{'p/front.py':'from absent import foo'},{'p/front.py':'from tests.foo import foo','tests/foo.py':'def foo(): pass'}):
 assert follow(dict(a,**extra),['p/front.py'],['foo'])==[]
assert follow(a,['p/front.py','abc','def'],['foo'])==[]
`))
test('directory recovery also follows the shared import root, retaining ordinary packages',()=>run(String.raw`
import tempfile,os
from pathlib import Path
from structural import import_root
src="""def origin(item):
    root = os.path.realpath(os.path.expanduser(item))
    if not os.path.isdir(root):
        root = os.path.dirname(root)
    while True:
        if not os.path.exists(os.path.join(root, '__init__.py')):
            return root
        root = os.path.dirname(root)
def discover(directory):
    return origin(directory)
"""
fn,edit=import_root(src,'discover','directory','m.py')
assert fn=='origin'
ns=dict(os=os)
exec(src.replace(edit['before'],edit['after']),ns)
get=ns['discover']
with tempfile.TemporaryDirectory() as tmp:
 parent=Path(tmp).resolve()
 folder=parent/'sound'
 folder.mkdir()
 assert get(folder)==str(folder)
 (folder/'sound.py').touch()
 assert get(folder)==str(parent)
 assert get(folder/'sound.py')==str(folder)
 (folder/'__init__.py').touch()
 assert get(folder)==str(parent)
assert import_root(src,'discover','other','m.py') is None
`))
