"""Opt-in, local-only recovery for bounded Python bug families.
Derive a unique site from a public symptom and executable syntax. No file
names, known line numbers, repository imports, hidden tests or saved patches.
"""
import ast,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from feedback import policy
def syntax(fn):
    # Keep the parser and exact source ranges here. Index 0 means absent.
    nodes=[None,*ast.walk(fn)]
    pos={node:i for i,node in enumerate(nodes)}
    def one(items):return pos[items[0]] if len(items)==1 else 0
    def row(n):
        d=dict(op=type(n).__name__,line=getattr(n,'lineno',0),end=getattr(n,'end_lineno',0))
        if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef,ast.If,ast.For,ast.While)):
            d.update(body=[pos[x] for x in n.body],other=bool(getattr(n,'orelse',[])))
        if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef)):d.update(word=n.name,left=one(n.args.args))
        elif isinstance(n,ast.If):
            d.update(left=pos[n.test],right=one(n.orelse),word=ast.unparse(n.test))
            if isinstance(n.test,ast.UnaryOp):d['uses']=list({x.id for x in ast.walk(n) if isinstance(x,ast.Name)})
        elif isinstance(n,ast.For):d.update(left=pos[n.target],word=ast.unparse(n.iter))
        elif isinstance(n,ast.Assign):d.update(left=one(n.targets),right=pos[n.value])
        elif isinstance(n,(ast.Starred,ast.keyword)):d.update(right=pos[n.value])
        elif isinstance(n,ast.Call):d.update(word=ast.unparse(n.func),body=[pos[x] for x in n.args],other=bool(n.keywords))
        elif isinstance(n,ast.Tuple):d['body']=[pos[x] for x in n.elts]
        elif isinstance(n,ast.JoinedStr) and n.values:d['right']=pos[n.values[-1]]
        elif isinstance(n,ast.ListComp):d.update(word=ast.unparse(n),left=one(n.generators))
        elif isinstance(n,ast.comprehension):d['left']=pos[n.target]
        elif isinstance(n,ast.Name):d['word']=n.id
        elif isinstance(n,ast.arg):d['word']=n.arg
        elif isinstance(n,ast.Constant) and isinstance(n.value,str):d['word']=n.value if len(n.value)<=11 else n.value[-2:]
        elif isinstance(n,ast.Expr):d.update(right=pos[n.value],word=ast.unparse(n))
        elif isinstance(n,(ast.List,ast.Return,ast.While)):d['word']=ast.unparse(n)
        return d
    return nodes,[row(n) for n in nodes]
def scan(issue,corpus):
    checks=policy('patterns',issue.lower())
    if not checks:return
    batch=[];refs=[]
    def matches():
        for hit in policy('syntax',batch):
            key,nodes,wrappers=refs[hit['scope']]
            node=nodes[hit['idx']];kind=hit['kind']
            args=((node.body[0],node.orelse[0]),) if kind=='tag-boundary' else hit['names']
            yield key,kind,wrappers[0] if kind=='empty-sequence' else nodes[1].name,(node,*args)
    for key,text in corpus.items():
        kinds=[c['kind'] for c in checks if all(mark in text for mark in c['markers']) and not (c['exclude'] and c['exclude'] in text)]
        if not kinds:continue
        try:tree=ast.parse(text)
        except (SyntaxError,ValueError,RecursionError):continue
        funcs=[n for n in ast.walk(tree) if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef))]
        for fn in funcs:
            if kinds==['empty-sequence'] and len(fn.body)!=6:continue
            nodes,rows=syntax(fn)
            wrappers=[w.name for w in funcs if isinstance(w,ast.FunctionDef) and w.lineno<fn.lineno<w.end_lineno]
            refs.append((key,nodes,wrappers))
            batch.append(dict(kinds=kinds,tree=rows,wrap=len(wrappers)))
            if len(refs)>=32 or sum(len(r[1]) for r in refs)>8000:
                yield from matches()
                batch.clear();refs.clear()
    if batch:yield from matches()
def unique(issue,corpus):
    it=scan(issue,corpus)
    first=next(it,None)
    if not first or next(it,None):raise ValueError('Need one supported source owner')
    return first
def replacement(source,key,kind,node,names,arms=()):
    lines=source.splitlines(keepends=True)[node.lineno-1:node.end_lineno]
    return policy('replacement',dict(file=key,kind=kind,lines=lines,pad=' '*node.col_offset,names=names,
                  boundaries=[arm.end_lineno-node.lineno for arm in arms],occurrences=source.count(''.join(lines))))
def import_root(source,fn,folder,key):
    # A directory may enter the import search path twice, once via
    # module expansion and once from the shared root selection helper.
    tree=ast.parse(source)
    owners=[n for n in ast.walk(tree) if isinstance(n,ast.FunctionDef) and n.name==fn]
    if len(owners)!=1:raise ValueError('Ambiguous directory owner')
    calls={n.func.id for n in ast.walk(owners[0]) if isinstance(n,ast.Call)
           and isinstance(n.func,ast.Name) and len(n.args)==1 and ast.unparse(n.args[0])==folder}
    candidates=[]
    for f in tree.body:
        if not isinstance(f,ast.FunctionDef) or f.name not in calls:continue
        nodes,rows=syntax(f)
        hit=policy('syntax',[dict(kinds=['import-root'],tree=rows,wrap=0)])
        if not hit:continue
        hit,=hit
        candidates.append((f.name,replacement(source,key,hit['kind'],nodes[hit['idx']],hit['names'])))
    if len(candidates)>1:raise ValueError('Ambiguous import roots')
    return candidates[0] if candidates else None
def explain(files,key,kind,owner,site):
    helper=import_root(files[key],owner,site[1],key) if kind=='directory-resolution' else None
    detail=policy('diagnosis',dict(kind=kind,owner=owner,helper=helper[0] if helper else ''))
    return dict(path=key,**detail),helper
def diagnosis(issue,files):
    return explain(files,*unique(issue,files))[0]
def propose(payload):
    if payload.get('observedFailure') is not True:raise ValueError('Missing reproduction')
    files=payload['files']
    key,kind,fn,site=unique(payload['issue'],files)
    desc,helper=explain(files,key,kind,fn,site)
    if any(payload['diagnosis'][k]!=desc[k] for k in ('cause','expected','contrast')):raise ValueError('Diagnosis changed')
    source=files[key]
    arms=site[1] if kind=='tag-boundary' else ()
    edits=[replacement(source,key,kind,site[0],[] if arms else site[1:],arms)]
    if helper:edits.append(helper[1])
    for change in edits:
        if source.count(change['before'])!=1:raise ValueError('Overlapping edits')
        source=source.replace(change['before'],change['after'],1)
    ast.parse(source)
    return dict(decision='propose',expected=desc['expected'],preserve=desc['contrast'],missing_context='',edits=edits)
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
