import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const run=s=>execFileSync('python3',['-B','-c',String.raw`
from structural import diagnosis,propose
src="""from collections.abc import Iterable
def dimensions(values):
    def walk(data):
        if not isinstance(data, Iterable):
            return [data], ()
        buffer = []
        kids, dimensions = zip(*[walk(x) for x in data])
        if len(set(dimensions)) != 1:
            raise ValueError('ragged')
        for y in kids:
            buffer.extend(y)
        return buffer, (len(dimensions),) + dimensions[0]
    return walk(values)
"""
issue='Empty array has the wrong shape'
def patch(source,red=True):
    files={'catalog.py':source}
    d=diagnosis(issue,files)
    assert d['symbols']==['dimensions']
    result=propose(dict(files=files,issue=issue,diagnosis=d,observedFailure=red))
    edit,=result['edits']
    assert source.count(edit['before'])==1
    return source.replace(edit['before'],edit['after'],1)
def refuse(source,red=True):
    try:patch(source,red)
    except ValueError:return
    raise AssertionError('unsupported pattern accepted')
`+s],{cwd})
test('shape handling separates child pairs from flat values, even with a generator',()=>run(`
before={};after={}
exec(src,before);exec(patch(src),after)
for value in (1,[0],[1,2],[[1,2],[3,4]]):
    assert before['dimensions'](value)==after['dimensions'](value)
assert after['dimensions']([])==([],(0,))
assert after['dimensions']([[],[]])==([],(2,0))
assert after['dimensions'](iter([0,1]))==([0,1],(2,))
assert after['dimensions'](iter([]))==([],(0,))
try:after['dimensions']([[],[1]])
except ValueError:pass
else:raise AssertionError('accepted ragged data')
`))
test('shape recovery needs a reproduced failure and a unique preserved structure',()=>run(`
refuse(src,False)
refuse(src+src.replace('dimensions','shape'))
for a,b in [('buffer = []','buffer = [0]'),('extend(y)','append(y)'),('!= 1','> 1'),('walk(x) for x','abs(x) for x'),('data])','data]) # preserve')]:
    refuse(src.replace(a,b))
refuse('scanned_items = None\\n'+src)
refuse(patch(src))
`))
