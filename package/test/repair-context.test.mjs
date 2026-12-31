import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const prefix=String.raw`
import appeal,json
def refuses(fn):
 try:fn()
 except ValueError:return
 raise AssertionError('accepted invalid input')
`
const run=s=>execFileSync('python3',['-B','-c',prefix+s],{cwd})
test('show whole edited functions without neighboring routines or ambiguous deletions',()=>run(String.raw`
a="def alpha():\n    return 0\n\ndef beta():\n    value=4\n    return value\n"
b=a.replace('value=4','value=7')
def context(x,y):return appeal.source_context({'x':x},{'x':y},['x'])
assert list(context(a,b).values())==['def beta():\n    value=7\n    return value\n']
refuses(lambda:context(a,a))
refuses(lambda:context(a,'some=0\n'+b))
refuses(lambda:context(a,a.replace('    value=4\n','')))
refuses(lambda:context(a,b.replace('value=7','value="'+('A'*13000)+'"')))
`))
test('reject ambiguous prompts, incomplete witness runs and duplicate example text',()=>run(String.raw`
s=[dict(kind=k,question=q,expected=b)for k,q,b in [('issue','Is A returned?',True),('issue','Is B returned?',True),('control','Is C returned?',False)]]
examples=['Case X returns 2','Case Y returns 9']
def go(spec=s,x=examples,observed=[True,True,False],extra=[False,True]):
 return appeal.checked_examples(spec,x,json.dumps(dict(observations=observed,examples=extra)))
questions,shown=go()
assert all(set(q)=={'question','kind'} for q in questions)
assert shown==[dict(case=k,observed=v)for k,v in zip(examples,[False,True])]
refuses(lambda:go([dict(s[0],question='In the same folder, is A returned?')]+s[1:]))
refuses(lambda:go(x=['is a   returned?',examples[1]]))
refuses(lambda:go(extra=[1,True]))
refuses(lambda:go(extra=[False]))
refuses(lambda:go(observed=[False,True,False]))
`))
