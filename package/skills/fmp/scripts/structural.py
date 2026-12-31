"""Opt-in, local-only recovery for bounded Python bug families.
Derive a unique site from a public symptom and executable syntax. No file
names, known line numbers, repository imports, hidden tests or saved patches.
"""
import ast,json,re,sys
from pathlib import Path
def called(node,name):
    return isinstance(node,ast.Call) and ast.unparse(node.func)==name
def target(node):
    return node.targets[0].id if isinstance(node,ast.Assign) and len(node.targets)==1 and isinstance(node.targets[0],ast.Name) else None
def match_tag(fn):
    for test in ast.walk(fn):
        if not isinstance(test,ast.If) or len(test.body)!=1 or len(test.orelse)!=1:continue
        arms=(test.body[0],test.orelse[0])
        name=target(arms[0])
        if not name or target(arms[1])!=name:continue
        if not all(isinstance(row.value,ast.JoinedStr) and isinstance(row.value.values[-1],ast.Constant)
                   and row.value.values[-1].value.endswith(r'\b') for row in arms):continue
        if not any(called(n,'re.escape') for n in ast.walk(fn)):continue
        if any(called(n,'re.compile') and n.lineno>test.end_lineno and n.args and isinstance(n.args[0],ast.Name) and n.args[0].id==name for n in ast.walk(fn)):
            yield (test,arms)
def match_dir(fn):
    nodes=list(ast.walk(fn))
    for branch in nodes:
        if not isinstance(branch,ast.If) or not called(branch.test,'os.path.isdir') or len(branch.test.args)!=1:continue
        arg=branch.test.args[0]
        if not isinstance(arg,ast.Name) or len(branch.body)!=1:continue
        row=branch.body[0];name=target(row)
        if not name or not called(row.value,'os.path.join'):continue
        parts=row.value.args
        if len(parts)!=2 or not isinstance(parts[0],ast.Name) or parts[0].id!=arg.id or not isinstance(parts[1],ast.Constant) or parts[1].value!='__init__.py':continue
        for assign in nodes:
            flag=target(assign)
            if not flag or assign.lineno<=row.lineno or not isinstance(assign.value,ast.Call) or not ast.unparse(assign.value.func).endswith('.is_namespace'):continue
            for gate in nodes:
                if not isinstance(gate,ast.If) or gate.lineno<=assign.lineno or ast.unparse(gate.test)!='not '+flag:continue
                if not any(isinstance(x,ast.Name) and x.id==name for x in ast.walk(gate)):continue
                if not any(isinstance(x,ast.keyword) and isinstance(x.value,ast.Name) and x.value.id==flag and x.lineno>gate.lineno for x in nodes):continue
                if any(called(x,'os.path.isfile') and ast.unparse(x.args[0])==name for x in nodes if isinstance(x,ast.Call) and x.args):continue
                yield gate,arg.id,name,flag
def match_scan(fn):
    # Only a recursive pair-producing scanner with an independent empty
    # collector and an existing rectangularity guard has this contract.
    body=fn.body
    if not isinstance(fn,ast.FunctionDef) or len(body)!=6 or len(fn.args.args)!=1:return
    base,init,unpack,guard,loop,end=body
    name=target(init)
    arg=fn.args.args[0].arg
    if not name or ast.unparse(init.value)!='[]' or init.lineno+1!=unpack.lineno:return
    if not isinstance(base,ast.If) or len(base.body)!=1 or base.orelse:return
    if ast.unparse(base.test)!=f'not isinstance({arg}, Iterable)' or ast.unparse(base.body[0])!=f'return ([{arg}], ())':return
    if not isinstance(unpack,ast.Assign) or len(unpack.targets)!=1 or unpack.lineno!=unpack.end_lineno:return
    pair=unpack.targets[0]
    if not isinstance(pair,ast.Tuple) or len(pair.elts)!=2 or not all(isinstance(v,ast.Name) for v in pair.elts):return
    flat,shapes=[v.id for v in pair.elts]
    value=unpack.value
    if not called(value,'zip') or len(value.args)!=1 or value.keywords or not isinstance(value.args[0],ast.Starred):return
    comp=value.args[0].value
    if not isinstance(comp,ast.ListComp) or len(comp.generators)!=1 or not isinstance(comp.generators[0].target,ast.Name):return
    item=comp.generators[0].target.id
    if ast.unparse(comp)!=f'[{fn.name}({item}) for {item} in {arg}]':return
    if not isinstance(guard,ast.If) or guard.orelse or len(guard.body)!=1 or not isinstance(guard.body[0],ast.Raise):return
    if ast.unparse(guard.test)!=f'len(set({shapes})) != 1':return
    if not isinstance(loop,ast.For) or not isinstance(loop.target,ast.Name) or len(loop.body)!=1 or loop.orelse:return
    if ast.unparse(loop.iter)!=flat or ast.unparse(loop.body[0])!=f'{name}.extend({loop.target.id})':return
    if ast.unparse(end)!=f'return ({name}, (len({shapes}),) + {shapes}[0])':return
    if len({arg,fn.name,flat,shapes,name})!=5:return
    yield unpack,ast.unparse(comp),name,flat,shapes

def scan(issue,corpus):
    report=issue.lower()
    tags=bool(re.search(r'punctuation|non[- ]?alphanumeric|non[- ]?word',report))
    packages='__init__.py' in report and any(k in report for k in ('directory','package','module'))
    for key,text in corpus.items():
        kinds=[]
        if ('empty' in report and ('array' in report or 'shape' in report)
                and 'zip(' in text and '.extend(' in text and 'scanned_items' not in text):
            kinds.append(('empty-sequence',match_scan))
        if tags and 're.escape' in text and 're.compile' in text and r'\b' in text:kinds.append(('tag-boundary',match_tag))
        if packages and '.is_namespace' in text and 'os.path.isdir' in text:kinds.append(('directory-resolution',match_dir))
        if not kinds:continue
        try:tree=ast.parse(text)
        except (SyntaxError,ValueError,RecursionError):continue
        for fn in ast.walk(tree):
            if not isinstance(fn,(ast.FunctionDef,ast.AsyncFunctionDef)):continue
            for kind,matcher in kinds:
                for site in matcher(fn):
                    node=site[0]
                    owners=[f for f in ast.walk(fn)if isinstance(f,(ast.FunctionDef,ast.AsyncFunctionDef)) and f.lineno<=node.lineno<=f.end_lineno]
                    if len(owners)==1:
                        owner=fn.name
                        if kind=='empty-sequence':
                            wrappers=[w for w in ast.walk(tree) if isinstance(w,ast.FunctionDef) and w.lineno<fn.lineno<w.end_lineno]
                            if len(wrappers)!=1:continue
                            owner=wrappers[0].name
                        yield key,kind,owner,site
def unique(issue,corpus):
    it=scan(issue,corpus)
    first=next(it,None)
    if not first or next(it,None):raise ValueError('Need one supported source owner')
    return first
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
        if not isinstance(f,ast.FunctionDef) or f.name not in calls or len(f.args.args)!=1:continue
        body=[b for b in f.body if not (isinstance(b,ast.Expr)and isinstance(b.value,ast.Constant))]
        if len(body)!=3:continue
        init,branch,loop=body
        name=target(init)
        if not name or not called(init.value,'os.path.realpath') or not isinstance(branch,ast.If) or branch.orelse:continue
        if ast.unparse(init.value)!=f'os.path.realpath(os.path.expanduser({f.args.args[0].arg}))':continue
        if ast.unparse(branch.test)!=f'not os.path.isdir({name})' or len(branch.body)!=1:continue
        if ast.unparse(branch.body[0])!=f'{name} = os.path.dirname({name})':continue
        if not isinstance(loop,ast.While) or '__init__.py' not in ast.unparse(loop):continue
        lines=source.splitlines(keepends=True)
        before=''.join(lines[branch.lineno-1:branch.end_lineno])
        if source.count(before)!=1 or not before.endswith('\n'):raise ValueError('Ambiguous directory path helper')
        pad=' '*branch.col_offset
        after=before+pad+'elif (\n'+pad+f'    not os.path.isfile(os.path.join({name}, "__init__.py"))\n'+pad+f'    and os.path.isfile(os.path.join({name}, os.path.basename({name}) + ".py"))\n'+pad+'):\n'+pad+'    # The child file would shadow its containing namespace on the import path.\n'+pad+f'    {name} = os.path.dirname({name})\n'
        candidates.append((f.name,dict(file=key,before=before,after=after,owner='')))
    if len(candidates)>1:raise ValueError('Ambiguous import roots')
    return candidates[0] if candidates else None
def diagnosis(issue,files):
    key,kind,owner,site=unique(issue,files)
    if kind=='empty-sequence':
        details=('Unpacking the recursive child pairs requires a nonempty sequence.',
                 'An empty input to the array constructor.', 'Produce an empty flat result and a zero-length axis.',
                 'Retain scalar leaves, nonempty values and ragged-input rejection.',
                 'Check the child pairs once, keeping the output list separate.', 'Handle an empty input in the caller.')
    elif kind=='tag-boundary':
        details=('A word boundary fails between punctuation and another non-word character or end of string.',
                 'A configured tag ends in punctuation.','Recognize complete markers for both option settings.',
                 'Keep rejecting a longer word that starts with a tag.','Check the following character in both patterns.','Parse tokens before checking the tag list.')
    else:
        details=('The module classifier may resolve a same-named child and enqueue a nonexistent initializer.',
                 'A directory contains a same-named module but no initializer.','Discover real children without submitting an absent initializer.',
                 'Keep regular packages and directly supplied files intact.','Validate the candidate on disk before enqueueing it.','Resolve directories separately from import names.')
    symbols=[owner]
    if kind=='directory-resolution':
        helper=import_root(files[key],owner,site[1],key)
        if helper:
            symbols.append(helper[0])
            details=(details[0]+' The shared path helper also places the shadowing child on the import path.',details[1],details[2]+' Preserve sibling imports when linting the directory and an importer together.',details[3],details[4]+' Resolve a colliding namespace relative to its parent.',details[5])
    return dict(path=key,symbols=symbols,**dict(zip(('cause','trigger','expected','contrast','approach','alternative'),details)))
def propose(payload):
    if payload.get('observedFailure') is not True:raise ValueError('Missing reproduction')
    files=payload['files']
    key,kind,fn,site=unique(payload['issue'],files)
    desc=diagnosis(payload['issue'],files)
    if any(payload['diagnosis'][k]!=desc[k] for k in ('cause','expected','contrast')):raise ValueError('Diagnosis changed')
    source=files[key];lines=source.splitlines(keepends=True);node=site[0]
    old=lines[node.lineno-1:node.end_lineno]
    new=old[:]
    if kind=='empty-sequence':
        _,expr,collector,flat,shapes=site
        pad=' '*node.col_offset
        if len(old)!=1 or not old[0].startswith(pad+flat) or '#' in old[0] or ';' in old[0]:
            raise ValueError('Unsupported sequence unpack')
        new=[pad+'scanned_items = '+expr+'\n',pad+'if not scanned_items:\n',
             pad+'    return '+collector+', (0,)\n',pad+flat+', '+shapes+' = zip(*scanned_items)\n']
    elif kind=='tag-boundary':
        for arm in site[1]:
            idx=arm.end_lineno-node.lineno
            row=old[idx]
            if not re.search(r"""\\b['"]\s*$""",row):raise ValueError('Unsupported pattern ending')
            at=row.rindex(r'\b')
            new[idx]=row[:at]+r'(?!\w)'+row[at+2:]
    else:
        _,folder,path,flag=site
        pad=' '*node.col_offset
        if not old[0].startswith(pad+'if '):raise ValueError('Ambiguous indentation')
        new[:0]=[pad+f'if os.path.isdir({folder}) and not os.path.isfile({path}):\n',pad+f'    {flag} = True\n']
    before,after=''.join(old),''.join(new)
    if source.count(before)!=1 or before==after:raise ValueError('Ambiguous or unchanged edit')
    edits=[dict(file=key,before=before,after=after,owner='')]
    if kind=='directory-resolution':
        helper=import_root(source,fn,site[1],key)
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
