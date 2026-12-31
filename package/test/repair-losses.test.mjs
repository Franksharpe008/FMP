import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const check=program=>execFileSync('python3',['-B','-c','from structural import diagnosis,propose,unique\nimport appeal,json\n'+program],{cwd})
const rows=String.raw`
s=[dict(kind='issue',question='Would this report match?',expected=True),dict(kind='control',question='Would the wrong word match?',expected=False),dict(kind='control',question='Does the ordinary case still match?',expected=True)]
answer=dict(q0='yes',q1='no',q2='yes',requirement='approve',preservation='approve')
`
test('independent review uses withheld observations and explicit decisions',()=>check(rows+String.raw`
p=appeal.questions(s,'[true,false,true]')
assert all(set(q)=={'kind','question'} for q in p)
assert 'expected' not in str(appeal.schema(p))
assert appeal.grade(answer,s)['matches'] and appeal.grade(answer,s)['protected']
for key,choices in [('q0',['no','unknown']),('q1',['yes','unknown']),('q2',['no','unknown']),('requirement',['reject','uncertain']),('preservation',['reject','uncertain'])]:
 for choice in choices:
  r=appeal.grade(dict(answer,**{key:choice}),s)
  assert not (r['matches'] and r['protected'])
`))
test('incomplete, contradictory and type-confused evidence fails closed',()=>check(rows+String.raw`
for val in ['[true,true,true]','[1,0,1]','[true,false]','[]','{}']:
 try:appeal.questions(s,val)
 except ValueError:pass
 else:raise AssertionError(val)
for reply in [{},dict(answer,unknown=True),dict(answer,q1=False)]:
 try:appeal.grade(reply,s)
 except ValueError:pass
 else:raise AssertionError(reply)
`))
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
