"""FMP · static link hints for Python classes and dynamic visitor methods."""
import ast,re
from collections import defaultdict
# No imports from the scanned tree. Only the host-approved source inventory is searchable.
def terms(s):
    return {i.lower() for i in re.findall(r'[a-zA-Z][a-zA-Z0-9]{2,}',s)}
def inspect(corpus,files,symbols,query):
    roots={part for s in symbols for part in s.split('.') if part}
    for name in files:
        try: tree=ast.parse(corpus[name])
        except (SyntaxError,ValueError):continue
        for c in ast.walk(tree):
            if isinstance(c,ast.ClassDef) and c.name in roots:
                roots.update(b.id for b in c.bases if isinstance(b,ast.Name) and b.id!='object')
    seen=defaultdict(list)
    for f,s in corpus.items():
        for m in re.finditer(r'(?m)^[ \t]*def\s+(_(?:print|visit|render|format|serialize|encode)_([A-Za-z0-9_]+))\s*\(',s):
            if m[2] in roots:seen[f].append(m[1])
    words=terms(query)
    matches=[]
    for f,defs in seen.items():
        weight=len(terms(f)&words)
        if weight:matches.append((-weight,f,sorted(set(defs))))
    matches.sort()
    # Don't widen scope if there are equally likely destinations.
    seenfiles=[(f,dd) for _,f,dd in matches if f in files]
    if len(files)<3 and matches and (len(matches)==1 or matches[0][0]!=matches[1][0]):
        _,f,dd=matches[0]
        if f not in files:seenfiles.append((f,dd))
    return seenfiles
def prioritize(source,symbols,query):
    out=set(symbols)
    for item in re.findall(r'\b[A-Za-z_][A-Za-z0-9_]*\b',query):
        if len(item)>3 and (item.startswith('_') or item[0].isupper()):out.add(item)
    # Python dispatch frequently builds method names at runtime.
    for m in re.finditer(r'(?m)^\s*def\s+(_(?:print|visit|render|format|serialize|encode)_([a-zA-Z0-9_]+))\s*\(',source):
        if m[2] in out:out.add(m[1])
    return sorted(out)

def support(corpus,files,query,budget=6500):
    """Small read-only source snippets for dynamic dispatch beyond the editable scope."""
    words=terms(query)
    if not words & {'printing','print','printer','renderer','visitor','dispatch','codegen','serialize','formatting','render','pretty','latex','format'}:return []
    hints={t for t in re.findall(r'\b[A-Z][a-zA-Z0-9_]{2,}\b',query)}
    byfile=[]
    for name,text in corpus.items():
        if name in files:continue
        overlap=terms(name)&words
        if not overlap:continue
        for m in re.finditer(r'(?m)^[ \t]*def[ \t]+(_(?:print|render|visit|serialize|format|encode)(?:_[a-zA-Z0-9_]+)?|doprint|emptyPrinter)\(',text):
            suffix=m[1].split('_')[-1]
            chunks={w.lower() for w in re.findall(r'[A-Z][a-z0-9]+',suffix)}
            direct=m[1] in ('_print','_render','_visit','_serialize','_format','_encode','doprint','emptyPrinter')
            relevance=(9 if suffix in hints else 0)+(5 if direct else 0)+len(words&chunks)
            if relevance:byfile.append((-relevance,-len(overlap),name,m[1],m.start()))
    result=[]
    for _,__,name,method,pos in sorted(byfile):
        if len(result)==5 or budget<300:break
        text=corpus[name][pos:pos+min(1700,budget)]
        lines=text.splitlines(keepends=True)
        depth=len(lines[0])-len(lines[0].lstrip())
        stop=next((i for i,l in enumerate(lines[1:],1) if l.strip() and len(l)-len(l.lstrip())<=depth),len(lines))
        chunk=''.join(lines[:stop])
        result.append([name,method,chunk])
        budget-=len(chunk)
    return result

def imported_owners(corpus, files, symbols):
    """Resolve explicitly named bindings in the approved corpus. Never execute source."""
    remaining=3-len(files)
    if remaining<=0:return []
    symbols={s.split('.')[-1] for s in symbols if isinstance(s,str)}
    bindings=defaultdict(set)
    for f in files:
        try:tree=ast.parse(corpus[f])
        except (SyntaxError,ValueError,RecursionError):continue
        for imp in ast.walk(tree):
            if not isinstance(imp,ast.ImportFrom):continue
            prefix=[]
            if imp.level:
                parts=f.split('/')[:-1]
                if imp.level>len(parts):continue
                prefix=parts[:len(parts)-imp.level+1]
            module=prefix+(imp.module or '').split('.') if imp.module else prefix
            if not module:continue
            for alias in imp.names:
                visible=alias.asname or alias.name
                if visible not in symbols or alias.name=='*':continue
                bindings[visible].add(('/'.join(module),alias.name))
    found=defaultdict(set)
    for name,locations in bindings.items():
        if len(locations)!=1:continue
        path,original=next(iter(locations))
        alternatives=[p for p in (path+'.py',path+'/__init__.py') if p in corpus]
        if len(alternatives)!=1:continue
        target=alternatives[0]
        if target in files or any(k in target.split('/')for k in ('test','tests','.git','..')):continue
        try:top=ast.parse(corpus[target]).body
        except (SyntaxError,ValueError,RecursionError):continue
        if sum(isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef))and node.name==original for node in top)==1:
            found[target].add(original)
    if len(found)>remaining:return []
    return sorted((k,sorted(v)) for k,v in found.items())
