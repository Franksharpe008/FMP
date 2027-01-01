"""One opt-in, snapshot-bound frame from a trusted public reproduction."""
import ast
import hashlib
from feedback import policy
import re


def locate(frame, corpus):
    # Never use a model's path to open a file. Work on the approved bytes only.
    if not isinstance(frame, dict) or set(frame) != {'file', 'method', 'line', 'sha256'}:
        raise ValueError('Expected one complete trace origin')
    path, method, line = frame['file'], frame['method'], frame['line']
    if (not isinstance(path, str) or path not in corpus or
            not isinstance(method, str) or not method.isidentifier() or type(line) is not int or line <= 0):
        raise ValueError('Invalid trace origin')
    source = corpus[path]
    policy('origin',dict(file=path,current=hashlib.sha256(source.encode()).hexdigest()==frame['sha256']))
    tree = ast.parse(source)
    functions = [n for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))
                 and n.lineno <= line <= n.end_lineno]
    if len(functions) != 1 or functions[0].name != method:
        raise ValueError('Trace origin does not identify one function')
    fn = functions[0]
    same = [n for n in ast.walk(tree) if isinstance(n, ast.ClassDef) and n.lineno < fn.lineno <= n.end_lineno]
    owner = '.'.join([n.name for n in sorted(same, key=lambda c:c.lineno)] + [method])
    return dict(file=path, owner=owner, method=method, line=line, start=fn.lineno, end=fn.end_lineno)


def reserve(origin, files, cause):
    """Require a matching diagnostic statement before replacing a file slot."""
    path = origin['file']
    if path in files:
        return list(files)
    if not (isinstance(cause, str) and
            re.search(r'(?<![\w./-])' + re.escape(path) + r'(?![\w./-])', cause) and
            re.search(r'\b' + re.escape(origin['method']) + r'\b', cause)):
        raise ValueError('Trace disagrees with selected source. Recheck diagnosis.')
    return [path, *files[:2]]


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
    if any(not isinstance(v,str) or not v.strip() or len(v)>300 or not v.isprintable() for v in proof.values()):
        raise ValueError('Invalid trace evidence')
    file=origin['file']
    return policy('trace',dict(file=file,owner=origin['owner'],line=origin['line'],proof=proof,
        positions=[i+1 for i,name in enumerate(menu) if name==file],
        input=proof['input'].strip(),output=proof['output'].strip(),control=proof['control'].strip()))
