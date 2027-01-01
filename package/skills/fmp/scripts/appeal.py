"""Local, independently predicted behavior with host-owned executable checks."""
import json
from feedback import policy
from scope24 import members,FUNCTIONS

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

def validated(spec):
    rows=facts(spec)
    policy('validate',dict(facts=rows))
    return rows
def validate(spec):validated(spec)
def questions(spec,stdout):
    return observe(facts(spec),stdout)['questions']
def schema(rows):return policy('predictions',len(rows))
def grade(reply,contract):
    return policy('grade',dict(facts=facts(contract),reply=reply))

def source_context(before,after,changes):
    """Show the complete changed functions. Decline incomplete or oversized contexts."""
    import difflib
    files=[];sources=[]
    for path in changes:
        lines=after[path].splitlines(keepends=True)
        try:defs=[(n.lineno,n.end_lineno) for n in members(after[path],FUNCTIONS)]
        except (SyntaxError,ValueError,RecursionError):
            if files:policy('review-batch',files)
            raise
        diff=difflib.SequenceMatcher(None,before[path].splitlines(keepends=True),lines,autojunk=False)
        files.append(dict(owners=defs,edits=[(a,b) for op,_,_,a,b in diff.get_opcodes() if op!='equal']))
        sources.append((path,lines))
    spans=policy('review-batch',files)
    owners={f'{p}:{a}':''.join(lines[a-1:b]) for (p,lines),ranges in zip(sources,spans,strict=True) for a,b in ranges}
    if not owners or len(json.dumps(owners))>12500:raise ValueError('Function review outside budget')
    return owners

def observe(rows,stdout,examples=...):
    import re
    data=json.loads(stdout)
    if examples is ...:return policy('repair-observations',dict(facts=rows,observed=data))
    if type(data)!=dict or set(data)!={'observations','examples'}:raise ValueError('Incomplete execution')
    names=[s if type(s)==str and 6<=len(s)<=250 and s.isprintable() else '' for s in examples] if type(examples)==list else []
    def key(s):return ' '.join(s.casefold().split())
    dependent=any(re.search(r'\b(?:the same|the above|as before|previous|aforementioned)\b',q['question'],re.I) for q in rows)
    return policy('repair-observations',dict(facts=rows,observed=data['observations'],dependent=dependent,
        names=names,results=data['examples'] if type(data['examples'])==list else [],
        questionKeys=[key(q['question']) for q in rows],keys=list(map(key,names))))

def checked_examples(spec,examples,stdout):
    checked=observe(validated(spec),stdout,examples)
    return checked['questions'],checked['examples']
