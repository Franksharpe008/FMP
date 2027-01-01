import {repairs} from './repair-api.mjs'
import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const check=program=>execFileSync('python3',['-B','-c','from structural import diagnosis,propose,unique\nimport appeal,json\n'+program],{cwd})
repairs(45,[
  "independent review uses withheld observations and explicit decisions",
  "incomplete, contradictory and type-confused evidence fails closed"
])
const helpers=String.raw`
def run(src,issue):
 files={'pack/dispatch.py':src}
 d=diagnosis(issue,files)
 payload=dict(issue=issue,files=files,diagnosis=d,observedFailure=True)
 resp=propose(payload)
 e=resp['edits'][0]
 assert e['before']!=e['after'] and src.count(e['before'])==1
 for p in (dict(payload,observedFailure=False),dict(payload,diagnosis=dict(d,cause='another'))):
  try: propose(p)
  except ValueError: pass
  else: raise AssertionError('unbound edit')
 for bad in ({'a.py':src,'b.py':src},{}):
  try:unique(issue,bad)
  except ValueError: pass
  else:raise AssertionError('no unique destination')
 return src.replace(e['before'],e['after'])
`
test('tag changes cover both option paths without matching longer words',()=>check(helpers+String.raw`
import re
src="""def flags(marker,optional):
    key = re.escape(marker)
    if optional:
        value = rf"({key}|{optional})\\b"
    else:
        value = rf"({key})\\b"
    return re.compile(value)
"""
result=run(src,'Non-word punctuation is ignored')
ns={'re':re}
exec(result,ns)
for tag in ['A+B','!!!','++','x']:
 for option in ['','ALT']:
  rx=ns['flags'](tag,option)
  assert rx.match(tag) and rx.match(tag+':') and not rx.match(tag+'z')
`))
test('directory fix preserves normal packages and detects ambiguous scopes',()=>check(helpers+String.raw`
src="""def inspect_place(entry):
    if os.path.isdir(entry):
        main = os.path.join(entry, '__init__.py')
    else:
        main = entry
    mode = resolver.is_namespace(info)
    if not mode:
        register(main)
    children(main, all_files=mode)
"""
result=run(src,'Missing __init__.py in a module')
assert 'if os.path.isdir(entry) and not os.path.isfile(main):' in result
assert 'mode = True' in result
`))
test('unrelated reports do not trigger a structural repair',()=>check(String.raw`
for text in ['print issue','ordinary filename','module __init__.py','punctuation']:
 try:unique(text,{'other.py':'def no_op(): pass'})
 except ValueError:pass
 else:raise AssertionError()
`))
