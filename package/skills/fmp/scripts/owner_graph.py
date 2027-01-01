"""FMP · static link hints for Python classes and dynamic visitor methods."""
import ast,re
from feedback import policy
from scope24 import members,OWNERS
# No imports from the scanned tree. Only the host-approved source inventory is searchable.
def terms(s):
    return {i.lower() for i in re.findall(r'[a-zA-Z][a-zA-Z0-9]{2,}',s)}
visitor=r'_(?:print|visit|render|format|serialize|encode)'
definition=visitor+r'_[a-zA-Z0-9_]+'
def inspect(corpus,files,symbols,query):
    classes=[]
    for path in files:
        try:tree=ast.parse(corpus[path])
        except (SyntaxError,ValueError):continue
        classes.extend(dict(name=c.name,bases=[b.id for b in c.bases if isinstance(b,ast.Name)]) for c in members(tree,ast.ClassDef))
    pattern=rf'(?m)^[ \t]*def\s+({definition})\s*\('
    words=terms(query)
    paths=sorted(corpus)
    rows=[dict(selected=p in files,overlap=len(terms(p)&words),methods=re.findall(pattern,corpus[p])) for p in paths]
    hits=policy('graph-links',dict(classes=classes,symbols=symbols,rows=rows,count=len(files)))
    return [(paths[h['index']],h['names']) for h in hits]

def priorities(sources,symbols,query):
    pattern=rf'(?m)^\s*def\s+({definition})\s*\('
    return policy('owner-priority',dict(symbols=list(symbols),tokens=re.findall(r'\b[A-Za-z_][A-Za-z0-9_]*\b',query),
                  methods=[re.findall(pattern,s) for s in sources]))
def prioritize(source,symbols,query):
    return priorities([source],symbols,query)[0]

def support(corpus,files,query,budget=6500):
    """Small read-only source snippets for dynamic dispatch beyond the editable scope."""
    words=terms(query)
    hints=re.findall(r'\b[A-Z][a-zA-Z0-9_]{2,}\b',query)
    byfile=[]
    for name,text in corpus.items():
        if name in files:continue
        overlap=terms(name)&words
        if not overlap:continue
        for m in re.finditer(rf'(?m)^[ \t]*def[ \t]+({visitor}(?:_[a-zA-Z0-9_]+)?|doprint|emptyPrinter)\(',text):
            byfile.append((name,m[1],m.start(),len(overlap)))
    byfile.sort()
    if not byfile:return []
    methods=[dict(name=m,overlap=n)for _,m,_,n in byfile]
    rows=[]
    for i in policy('related-reading',dict(words=sorted(words),hints=hints,methods=methods)):
        name,method,pos,_=byfile[i]
        rows.append((name,method,corpus[name][pos:pos+1700]))
    if not rows:return []
    shapes=[[(len(s),len(s)-len(s.lstrip())) for s in text.splitlines(True)] for _,_,text in rows]
    sizes=policy('repair-lengths',dict(methods=shapes,budget=max(0,min(8500,budget))))
    return [[name,method,text[:size]] for (name,method,text),size in zip(rows,sizes)]

def imported_owners(corpus, files, symbols):
    """Resolve explicitly named bindings in the approved corpus. Never execute source."""
    if len(files)>=3:return []
    imports=[]
    for f in files:
        try:tree=ast.parse(corpus[f])
        except (SyntaxError,ValueError,RecursionError):continue
        for n in members(tree,ast.ImportFrom):
            imports.extend(dict(file=f,level=n.level,module=n.module or '',name=a.name,visible=a.asname or a.name) for a in n.names)
    paths=sorted(corpus)
    hits=policy('graph-imports',dict(paths=paths,selected=files,imports=imports,symbols=[s for s in symbols if isinstance(s,str)]))
    for h in hits:
        try:top=ast.parse(corpus[paths[h['index']]]).body
        except (SyntaxError,ValueError,RecursionError):top=[]
        h['top']=[n.name for n in top if isinstance(n,OWNERS)]
    return [(paths[h['index']],h['names']) for h in policy('graph-bound',dict(count=len(files),hits=hits))] if hits else []
