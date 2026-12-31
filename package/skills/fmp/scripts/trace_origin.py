"""One opt-in, snapshot-bound frame from a trusted public reproduction."""
import ast
import hashlib
from pathlib import PurePosixPath
import re


def locate(frame, corpus):
    # Never use a model's path to open a file. Work on the approved bytes only.
    if not isinstance(frame, dict) or set(frame) != {'file', 'method', 'line', 'sha256'}:
        raise ValueError('Expected one complete trace origin')
    path, method, line = frame['file'], frame['method'], frame['line']
    if (not isinstance(path, str) or path not in corpus or
            not re.fullmatch(r'[A-Za-z0-9_][A-Za-z0-9_./-]*\.py', path) or
            str(PurePosixPath(path)) != path or set(PurePosixPath(path).parts) &
            {'..', '.git', 'tests', 'test', 'testing', 'testutils', 'benchmarks'} or
            PurePosixPath(path).name.startswith(('test_', 'bench_')) or path.endswith('_test.py') or
            not isinstance(method, str) or not method.isidentifier() or type(line) is not int or line <= 0):
        raise ValueError('Invalid trace origin')
    source = corpus[path]
    if hashlib.sha256(source.encode()).hexdigest() != frame['sha256']:
        raise ValueError('Stale trace origin')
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
    if proof['input'].strip()==proof['output'].strip() or proof['control'].strip()==proof['input'].strip():
        raise ValueError('A change and an independent control are required')
    file=origin['file']
    owner=origin['owner']
    if menu.count(file)!=1:
        raise ValueError('Trace file missing or ambiguous')
    return dict(files=[menu.index(file)+1],symbols=[owner],
                cause=f"{file}:{owner} at line {origin['line']} returned {proof['output']} for {proof['input']}. Check where that transformation changes the reported behavior.",
                trigger=proof['input'],expected=proof['expected'],contrast=proof['control'],
                approach='Locate the earliest invalid transformation in the traced method and preserve valid cases.',
                alternative='Check whether the caller passed invalid data and hold if the traced method is not responsible.')
