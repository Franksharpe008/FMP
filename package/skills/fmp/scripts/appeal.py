"""Local, independently predicted behavior with host-owned executable checks."""
import json
from feedback import policy

def facts(spec):
    if type(spec)!=list or not 3<=len(spec)<=8:raise ValueError('Expect 3-8 observations')
    rows=[]
    for item in spec:
        if type(item)!=dict or set(item)!={'kind','question','expected'} or type(item['expected'])!=bool or type(item['question'])!=str or type(item['kind'])!=str:
            raise ValueError('Ambiguous observation')
        q=item['question']
        if len(q)>300 or not q.isprintable():raise ValueError('Ambiguous observation')
        rows.append(dict(item,folded=q.casefold(),printable=q.isprintable(),length=len(q)))
    return rows

def validate(spec):policy('validate',dict(facts=facts(spec)))
def questions(spec,stdout):
    rows=facts(spec)
    values=json.loads(stdout)
    return policy('questions',dict(facts=rows,observed=values))
def schema(rows):
    answers={f'q{i}':dict(type='string',enum=['yes','no','unknown'])for i in range(len(rows))}
    for field in ('requirement','preservation'):
        answers[field]=dict(type='string',enum=['approve','reject','uncertain'])
    return dict(type='object',properties=answers,required=list(answers),additionalProperties=False)
def grade(reply,contract):
    return policy('grade',dict(facts=facts(contract),reply=reply))

def source_context(before,after,changes):
    """Show the complete changed functions. Decline incomplete or oversized contexts."""
    import ast,difflib
    owners={}
    for path in changes:
        lines=after[path].splitlines(keepends=True)
        defs=[n for n in ast.walk(ast.parse(after[path])) if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef))]
        diff=difflib.SequenceMatcher(None,before[path].splitlines(keepends=True),lines,autojunk=False)
        for op,_,_,start,end in diff.get_opcodes():
            if op=='equal':continue
            choices=[n for n in defs if n.lineno<=start+1 and max(end,start+1)<=n.end_lineno]
            if not choices or start==end:raise ValueError('Review needs a complete edited function')
            n=min(choices,key=lambda x:x.end_lineno-x.lineno)
            owners[f'{path}:{n.lineno}']=''.join(lines[n.lineno-1:n.end_lineno])
    if not owners or len(json.dumps(owners))>12500:raise ValueError('Function review outside budget')
    return owners

def checked_examples(spec,examples,stdout):
    import re
    validate(spec)
    data=json.loads(stdout)
    if type(data)!=dict or set(data)!={'observations','examples'}:raise ValueError('Incomplete execution')
    rows=questions(spec,json.dumps(data['observations']))
    if any(re.search(r'\b(?:the same|the above|as before|previous|aforementioned)\b',row['question'],re.I) for row in rows):
        raise ValueError('Make each shuffled question self-contained')
    results=data['examples']
    if type(examples)!=list or not 2<=len(examples)<=8 or type(results)!=list or len(results)!=len(examples):
        raise ValueError('Example count mismatch')
    seen={' '.join(q['question'].casefold().split()) for q in rows}
    out=[]
    for name,val in zip(examples,results):
        if type(name)!=str or not 6<=len(name)<=250 or not name.isprintable() or type(val)!=bool:
            raise ValueError('Bad example')
        key=' '.join(name.casefold().split())
        if key in seen:raise ValueError('Duplicate observation')
        seen.add(key)
        out.append(dict(case=name,observed=val))
    return rows,out
