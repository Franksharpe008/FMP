"""One opt-in, snapshot-bound frame from a trusted public reproduction."""
import ast,re
from feedback import policy
from scope24 import members,sha


def observation(source,file,method,line):
    nodes=[dict(name=n.name,start=n.lineno,end=n.end_lineno,cls=isinstance(n,ast.ClassDef))
           for n in members(source) if n.lineno<=line<=n.end_lineno]
    return dict(file=file,method=method,line=line,nodes=nodes)

def locate(frame, corpus):
    # Never use a model's path to open a file. Work on the approved bytes only.
    if not isinstance(frame, dict) or set(frame) != {'file', 'method', 'line', 'sha256'}:
        raise ValueError('Expected one complete trace origin')
    path, method, line = frame['file'], frame['method'], frame['line']
    if (not isinstance(path, str) or path not in corpus or
            not isinstance(method, str) or not method.isidentifier() or type(line) is not int or line <= 0):
        raise ValueError('Invalid trace origin')
    source = corpus[path]
    policy('origin',dict(file=path,current=sha(source.encode())==frame['sha256']))
    return policy('graph-frame',dict(strict=True,rows=[observation(source,path,method,line)]))[0]


def reservation(origin,files,cause):
    path=origin['file']
    agrees=(path not in files and isinstance(cause,str) and
            re.search(r'(?<![\w./-])'+re.escape(path)+r'(?![\w./-])',cause) and
            re.search(r'\b'+re.escape(origin['method'])+r'\b',cause))
    return policy('repair-reserve',dict(requested=files,file=path,agrees=bool(agrees)))

def reserve(origin,files,cause):
    return reservation(origin,files,cause)['selected']

def include(origin, source, visible, limit):
    # Keep the entire method or refuse before asking for an edit.
    block = ''.join(source.splitlines(True)[origin['start']-1:origin['end']])
    if block in visible and len(visible) <= limit:
        return visible
    if not block or len(block) > limit:
        raise ValueError('Trace method exceeds context budget')
    return block


def route(origin, proof, menu):
    """Form a bounded source hypothesis from operator-supplied trace evidence."""
    if type(proof) is not dict or set(proof) != {'input','output','control','expected'}:
        raise ValueError('Incomplete trace evidence')
    valid=all(isinstance(v,str) and len(v)<=300 and v.isprintable() for v in proof.values())
    return policy('trace-case',dict(file=origin['file'],owner=origin['owner'],line=origin['line'],menu=menu,proof=proof if valid else None))
