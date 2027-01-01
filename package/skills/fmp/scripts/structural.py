"""Local structural recovery. Only the host parses Python and rechecks proposed syntax."""
import ast,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from feedback import policy

def syntax(fn):
    # Preserve parser order. Edges index the same function, with zero for absence.
    nodes=[None,*ast.walk(fn)]
    pos={node:i for i,node in enumerate(nodes)}
    unparse={ast.If:"test",ast.For:"iter",ast.Call:"func"}
    def row(n):
        d=dict(op=type(n).__name__,line=getattr(n,'lineno',0),end=getattr(n,'end_lineno',0),col=getattr(n,'col_offset',0))
        if not n:return d
        for k,v in ast.iter_fields(n):
            if isinstance(v,ast.arguments):v=v.args
            if isinstance(v,list) and k in ('body','orelse','args','keywords','targets','elts','values','generators'):
                d[k]=[pos[x] for x in v]
            elif k in ('test','target','value') and isinstance(v,ast.AST):d[k]=pos[v]
        if isinstance(n,ast.If) and isinstance(n.test,ast.UnaryOp):
            d['uses']=list({x.id for x in ast.walk(n) if isinstance(x,ast.Name)})
        field=unparse.get(type(n))
        if field:d['word']=ast.unparse(getattr(n,field))
        elif isinstance(n,(ast.ListComp,ast.Expr,ast.List,ast.Return,ast.While)):d['word']=ast.unparse(n)
        elif isinstance(n,ast.Constant) and isinstance(n.value,str):d['word']=n.value if len(n.value)<=11 else n.value[-2:]
        elif isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef)):d['word']=n.name
        elif isinstance(n,ast.Name):d['word']=n.id
        elif isinstance(n,ast.arg):d['word']=n.arg
        return d
    return [row(n) for n in nodes]

def scan(issue,corpus):
    checks=policy('patterns',issue.lower())
    if not checks:return
    batch=[]
    for key,text in corpus.items():
        kinds=[c['kind'] for c in checks if all(mark in text for mark in c['markers']) and not (c['exclude'] and c['exclude'] in text)]
        if not kinds:continue
        try:tree=ast.parse(text)
        except (SyntaxError,ValueError,RecursionError):continue
        funcs=[n for n in ast.walk(tree) if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef))]
        for fn in funcs:
            if kinds==['empty-sequence'] and len(fn.body)!=6:continue
            wrappers=[w.name for w in funcs if isinstance(w,ast.FunctionDef) and w.lineno<fn.lineno<w.end_lineno]
            batch.append(dict(file=key,kinds=kinds,tree=syntax(fn),wrappers=wrappers))
            if len(batch)>=32 or sum(len(r['tree']) for r in batch)>8000:
                yield from policy('sites',batch)
                batch.clear()
    if batch:yield from policy('sites',batch)

def unique(issue,corpus):
    it=scan(issue,corpus)
    s=next(it,None)
    if not s or next(it,None):raise ValueError('Need one supported source owner')
    return s['file'],s['kind'],s['owner'],s

def import_root(source,fn,folder,key):
    tree=ast.parse(source)
    owners=[n for n in ast.walk(tree) if isinstance(n,ast.FunctionDef) and n.name==fn]
    if len(owners)!=1:raise ValueError('Ambiguous directory owner')
    calls={n.func.id for n in ast.walk(owners[0]) if isinstance(n,ast.Call)
           and isinstance(n.func,ast.Name) and len(n.args)==1 and ast.unparse(n.args[0])==folder}
    hits=[]
    for f in tree.body:
        if isinstance(f,ast.FunctionDef) and f.name in calls:
            hits.extend(policy('sites',[dict(file=key,kinds=['import-root'],tree=syntax(f))]))
    if len(hits)>1:raise ValueError('Ambiguous import roots')
    if hits:return hits[0]['owner'],policy('structural',dict(site=hits[0],lines=source.splitlines(True)))

def diagnosis(issue,files,prior=None):
    key,kind,owner,site=unique(issue,files)
    source=files[key]
    helper=import_root(source,owner,site['names'][0],key) if kind=='directory-resolution' else None
    return policy('structural',dict(site=site,helper=helper[0] if helper else '',extra=helper[1] if helper else None,
                                     prior=prior,lines=source.splitlines(True) if prior is not None else []))

def propose(payload):
    if payload.get('observedFailure') is not True:raise ValueError('Missing reproduction')
    change=diagnosis(payload['issue'],payload['files'],payload['diagnosis'])
    ast.parse(change['source'])
    return change['proposal']

def main(job):
    payload=job['payload']
    if job['role']=='diagnose':
        answer=dict(payload['structuralDiagnosis'])
        index={name:i for i,name in payload['menu']}
        answer['files']=[index[answer.pop('path')]]
    elif job['role']=='edit':answer=propose(payload)
    else:raise ValueError('A separate reviewer is required')
    print(json.dumps(dict(role=job['role'],token=job['token'],answer=answer,usage=dict(provider='local-static',input_tokens=0,output_tokens=0))))
if __name__=='__main__':main(json.load(sys.stdin))
