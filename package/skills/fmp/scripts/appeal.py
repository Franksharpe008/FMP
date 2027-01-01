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
def schema(rows):return policy('predictions',len(rows))
def grade(reply,contract):
    return policy('grade',dict(facts=facts(contract),reply=reply))

def source_context(before,after,changes):
    """Show the complete changed functions. Decline incomplete or oversized contexts."""
    import ast,difflib
    owners={}
    for path in changes:
        lines=after[path].splitlines(keepends=True)
        defs=[(n.lineno,n.end_lineno) for n in ast.walk(ast.parse(after[path])) if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef))]
        diff=difflib.SequenceMatcher(None,before[path].splitlines(keepends=True),lines,autojunk=False)
        edits=[(a,b) for op,_,_,a,b in diff.get_opcodes() if op!='equal']
        for a,b in policy('review-spans',dict(owners=defs,edits=edits)):
            owners[f'{path}:{a}']=''.join(lines[a-1:b])
    if not owners or len(json.dumps(owners))>12500:raise ValueError('Function review outside budget')
    return owners

def checked_examples(spec,examples,stdout):
    import re
    validate(spec)
    data=json.loads(stdout)
    if type(data)!=dict or set(data)!={'observations','examples'}:raise ValueError('Incomplete execution')
    names=[s if type(s)==str and 6<=len(s)<=250 and s.isprintable() else '' for s in examples] if type(examples)==list else []
    def key(s):return ' '.join(s.casefold().split())
    dependent=any(re.search(r'\b(?:the same|the above|as before|previous|aforementioned)\b',q['question'],re.I) for q in spec)
    checked=policy('examples',dict(facts=facts(spec),observed=data['observations'],dependent=dependent,
        names=names,results=data['examples'] if type(data['examples'])==list else [],
        questionKeys=[key(q['question']) for q in spec],keys=list(map(key,names))))
    return checked['questions'],checked['examples']
