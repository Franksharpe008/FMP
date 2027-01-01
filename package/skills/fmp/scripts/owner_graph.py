"""FMP · static link hints for Python classes and dynamic visitor methods."""
import ast,re
from feedback import policy
# No imports from the scanned tree. Only the host-approved source inventory is searchable.
def terms(s):
    return {i.lower() for i in re.findall(r'[a-zA-Z][a-zA-Z0-9]{2,}',s)}
def inspect(corpus,files,symbols,query):
    classes=[]
    for path in files:
        try:tree=ast.parse(corpus[path])
        except (SyntaxError,ValueError):continue
        classes.extend(dict(name=c.name,bases=[b.id for b in c.bases if isinstance(b,ast.Name)]) for c in ast.walk(tree) if isinstance(c,ast.ClassDef))
    visitor=r'(?m)^[ \t]*def\s+(_(?:print|visit|render|format|serialize|encode)_[A-Za-z0-9_]+)\s*\('
    words=terms(query)
    paths=sorted(corpus)
    rows=[dict(selected=p in files,overlap=len(terms(p)&words),methods=re.findall(visitor,corpus[p])) for p in paths]
    hits=policy('graph-links',dict(classes=classes,symbols=symbols,rows=rows,count=len(files)))
    return [(paths[h['index']],h['names']) for h in hits]

def prioritize(source,symbols,query):
    tokens=re.findall(r'\b[A-Za-z_][A-Za-z0-9_]*\b',query)
    methods=[dict(name=m[1],suffix=m[2]) for m in re.finditer(r'(?m)^\s*def\s+(_(?:print|visit|render|format|serialize|encode)_([a-zA-Z0-9_]+))\s*\(',source)]
    return policy('symbols',dict(symbols=list(symbols),tokens=tokens,methods=methods))

def support(corpus,files,query,budget=6500):
    """Small read-only source snippets for dynamic dispatch beyond the editable scope."""
    words=terms(query)
    hints={t for t in re.findall(r'\b[A-Z][a-zA-Z0-9_]{2,}\b',query)}
    byfile=[]
    for name,text in corpus.items():
        if name in files:continue
        overlap=terms(name)&words
        if not overlap:continue
        for m in re.finditer(r'(?m)^[ \t]*def[ \t]+(_(?:print|render|visit|serialize|format|encode)(?:_[a-zA-Z0-9_]+)?|doprint|emptyPrinter)\(',text):
            suffix=m[1].split('_')[-1]
            chunks={w.lower() for w in re.findall(r'[A-Z][a-z0-9]+',suffix)}
            byfile.append((name,m[1],m.start(),dict(name=m[1],overlap=len(overlap),hint=suffix in hints,chunks=len(words&chunks))))
    byfile.sort(key=lambda row:row[:3])
    result=[]
    if not byfile:return result
    for i in policy('reading',dict(words=sorted(words),items=[r[3] for r in byfile])):
        if budget<300:break
        name,method,pos,_=byfile[i]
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
    if len(files)>=3:return []
    imports=[]
    for f in files:
        try:tree=ast.parse(corpus[f])
        except (SyntaxError,ValueError,RecursionError):continue
        for n in ast.walk(tree):
            if isinstance(n,ast.ImportFrom):
                imports.extend(dict(file=f,level=n.level,module=n.module or '',name=a.name,visible=a.asname or a.name) for a in n.names)
    paths=sorted(corpus)
    hits=policy('graph-imports',dict(paths=paths,selected=files,imports=imports,symbols=[s for s in symbols if isinstance(s,str)]))
    for h in hits:
        try:top=ast.parse(corpus[paths[h['index']]]).body
        except (SyntaxError,ValueError,RecursionError):top=[]
        h['top']=[n.name for n in top if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef))]
    return [(paths[h['index']],h['names']) for h in policy('graph-bound',dict(count=len(files),hits=hits))] if hits else []
