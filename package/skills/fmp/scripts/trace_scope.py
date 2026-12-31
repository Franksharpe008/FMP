"""FMP optional offline recovery aid. Use a trusted, scrubbed public reproducer.
Pass frames as relative (path, function, line) triples and an approved source
dictionary. It returns candidate methods only, never an approval or an edit.
"""
import ast
from pathlib import PurePosixPath
def recurring(frames, sources):
    if not 3<=len(frames)<=2048: raise ValueError('Outside bounded trace')
    for f,method,n in frames:
        parts=PurePosixPath(f).parts
        if f not in sources or f.startswith('/') or not f.endswith('.py') or set(parts)&{'..','test','tests','.git'} or not method.isidentifier() or type(n)!=int or n<1:
            raise ValueError('Unapproved frame')
    best=None
    for width in range(1,min(65,len(frames)//3+1)):
        end=len(frames)
        while end>width and frames[end-1]==frames[end-width-1]:end-=1
        if end<=len(frames)-2*width:
            best=frames[end-width:end];break
    if not best: return []
    candidates=[]
    for f,method,n in best:
        if method.startswith('__') or method in ('wrapper','wrapped','_wrapper'):continue
        tree=ast.parse(sources[f])
        owners=[v for v in ast.walk(tree)if isinstance(v,(ast.FunctionDef,ast.AsyncFunctionDef)) and v.name==method and v.lineno<=n<=v.end_lineno]
        if len(owners)!=1: raise ValueError('Frame mismatch')
        classes=[v for v in ast.walk(tree) if isinstance(v,ast.ClassDef) and v.lineno<owners[0].lineno<=v.end_lineno]
        label='.'.join([c.name for c in sorted(classes,key=lambda c:c.lineno)]+[method])
        if (f,label,n) not in candidates:candidates.append((f,label,n))
    return candidates[:3]
