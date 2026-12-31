"""FMP authorized isolated Python workflow. Runs trusted programs from a local manifest only."""
import sys,os,subprocess as sp,hashlib,json,tempfile,ast,re,time
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import scope24 as src
import owner_graph,feedback,appeal
def need(ok,cause):
    if not ok:raise ValueError(cause)
def pack(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def freeze(x):return hashlib.sha256(pack(x).encode()).hexdigest()
def obj(**props):
    return dict(type='object',additionalProperties=False,properties=props,required=list(props))
string={'type':'string'}
def strings():return dict(type='array',items=string)
def line(x):
    need(isinstance(x,str) and x.strip() and not any(ord(c)<32 and not c.isspace() for c in x),'Invalid evidence')
    return ' '.join(x.split())[:480]
def command(v):
    need(isinstance(v,list) and v and all(type(s)==str and s for s in v) and Path(v[0]).is_absolute() and os.access(v[0],os.X_OK),'Trusted absolute executable required')
    return v
def inventory(job):
    base=Path(job['root'])
    need(base.is_absolute() and base.is_dir() and 1<=len(job['paths'])<=5000,'Invalid project')
    base=base.resolve()
    result={}
    for name in sorted(job['paths']):
        p=base/name
        need(name not in result and p.is_relative_to(base) and '..' not in p.parts and not Path(name).is_absolute() and p.resolve()==p and p.is_file(),'Unexpected path')
        need(not set(Path(name).parts)&{'test','tests','testing','.git'} and not p.name.startswith('test_') and not p.name.endswith('_test.py'),'Tests cannot be edited')
        result[name]=p.read_bytes().decode('utf-8')
    return result
def search(issue,corpus,enhanced=False):
    title=src.terms(issue.splitlines()[0])
    words=title|set(list(dict.fromkeys(i.lower() for i in src.token.findall(issue[:5000]) if i.lower() not in src.stop))[:80])
    outputs=set(re.findall(r'\b(?:yield|returns?|produce|expect(?:ed)?|should give)\s+[\x60\'"]*([a-z_]\w{2,62})\s*\(',issue[:6000].lower())) if enhanced else set()
    # A named API in the first line or the subject of a rewrite can be
    # missing from a shortlist dominated by calls in other files.
    if enhanced:
        subject=re.match(r'^(?:[\x60\'"]*([a-z_]\w{2,62})\s*\(|rewrite\s+([a-z_]\w+)\s+(?:as|to)\b)', issue.splitlines()[0].lower())
        if subject and not re.search(r'Traceback \(most recent call last\)|\.py\s+in\s+\w+\(|File\s+["\x27][^\n]+\.py["\x27],\s*line\s+\d+',issue):
            outputs.add(subject[1] or subject[2])
    defs={k:('class '+k+'(', 'def '+k+'(') for k in sorted(outputs)[:5]}
    # A missing short term also excludes every longer term containing it.
    # Group substring dependencies once per query. This preserves each score.
    terms=[]
    if enhanced:
        for t in sorted(words,key=lambda k:(len(k),k)):
            requires=next((i for i in range(len(terms)-1,-1,-1) if terms[i][0] in t),None)
            terms.append((t,5 if t in title else 1,requires,defs.get(t)))
    outside=tuple(v for k,v in defs.items() if k not in words)
    def declaration_score(low,forms):
        # Locate the shared suffix once, then verify both possible prefixes.
        suffix=forms[1][4:]
        pos=low.find(suffix)
        is_class=is_def=False
        # Bound Python-level work for very common calls.
        for _ in range(8):
            if pos<0:break
            is_class=is_class or low.endswith('class ',0,pos)
            is_def=is_def or low.endswith('def ',0,pos)
            if is_class and is_def:break
            pos=low.find(suffix,pos+1)
        if pos>=0 and not (is_class and is_def):
            return 500*((forms[0] in low)+(forms[1] in low))
        return 500*(is_class+is_def)
    def rank(name):
        low=corpus[name].lower()
        parts=src.terms(name)
        if enhanced:
            # Keep all approved files and scoring terms. Check output definitions
            # only when the user supplies an expected expression.
            total=2000 if name in issue else 0
            matched=[]
            for term,weight,requires,forms in terms:
                hit=(requires is None or matched[requires]) and term in low
                matched.append(hit)
                if hit:
                    total+=weight*10 if term in parts else weight
                    if forms:total+=declaration_score(low,forms)
            for forms in outside:total+=declaration_score(low,forms)
            return (-total,name)
        return (-sum((5 if t in title else 1)*(10 if t in parts else 1)for t in words if t in low)-2000*(name in issue),name)
    result=[]; size=0
    for name in sorted(corpus,key=rank):
        nb=len(corpus[name].encode())
        if not corpus[name].strip() or size+nb>1550000:continue
        result.append(dict(file=name,source=corpus[name]));size+=nb
        if len(result)==50:break
    return dict(issue=issue,task='repair',sources=result)
def anchors(nav,files):
    names=[s.split('.')[-1] for s in nav['symbols'] if re.fullmatch(r'[.\w]{2,100}',s)][:10]
    found=[]
    for name,text in files.items():
        for node in ast.walk(ast.parse(text)):
            if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)) and node.name in names:
                found.append([name,node.name,node.lineno])
    need(found,'Diagnosis lacks an existing definition')
    return names,found[:20]
def conduct(job,log,scratch,cli):
    need(job.get('allow')=='isolated-repair' and job['contract']==freeze({k:v for k,v in job.items() if k!='contract'}),'Wrong approval scope')
    need(job['limit']==1 and type(job['limit'])==int,'Bounded proposal limit required')
    need(job['worker']!=job['reviewer'],'Use a separate reviewer')
    for k in ('worker','reviewer','target','baseline'):command(job[k])
    need(job['target']!=job['baseline'],'Distinct controls required')
    issue=job['issue'];line(issue)
    upgrades=job.get('retroPlus',[])
    need(type(upgrades)==list and len(set(upgrades))==len(upgrades) and set(upgrades)<={'diagnosis','repair','recovery'},'Unknown local decision stage')
    signal=line(job['signal'])
    if job.get('challenge'):
        need('codex-once' not in job['worker'],'Use local workers for follow-up challenges')
        if 'examples' in job['challenge']:
            need('observations' in job['challenge'],'Examples require separate withheld observations')
        if 'observations' in job['challenge']:appeal.validate(job['challenge']['observations'])
    name=job['testPath']
    need(re.fullmatch(r'[a-zA-Z][\w-]*\.(txt|json|py)',name) and name not in job['paths'],'Invalid test path')
    goal=line(job['goal']);owner=line(job['by'])
    env={k:v for k,v in os.environ.items() if not k.startswith(('GIT_','FMP_')) and k not in ('NODE_OPTIONS','PYTHONPATH','PYTHONHOME')}
    env.update(FMP_HOME=str(scratch/'state'),FMP_PERSON='conductor',FMP_PROFILE='repair',FMP_PROJECT='isolated',GIT_CONFIG_GLOBAL='/dev/null',GIT_CONFIG_NOSYSTEM='1',GIT_TERMINAL_PROMPT='0')
    root=scratch/'work';root.mkdir()
    def run(argv,x=None,codes=(0,),wd=root,timeout=110):
        p=sp.run(argv,text=True,input=pack(x) if x is not None else '',cwd=wd,env=env,capture_output=True,timeout=timeout)
        need(p.returncode in codes,'Process failed: '+str(Path(argv[0]).name)+' '+p.stderr[-220:])
        return p.stdout
    def git(*v):
        out=run(['git','-c','user.name=FMP','-c','user.email=local@invalid','-c','core.hooksPath=/dev/null',*v])
        # A trailing space can be a required context line in a unified diff.
        return out if v[0]=='diff' and '--name-only' not in v else out.strip()
    def commit(label):
        git('add','-A');git('commit','-qm',label);return git('rev-parse','HEAD')
    def api(op,x,*flags):return json.loads(run(cli+['dev',op,*flags],x))
    rev=0
    def dev(*v,read=False,**x):
        nonlocal rev
        if not read:x['revision']=rev
        data=json.loads(run(cli+['dev',*v],x,(0,2)))
        if not read:rev=data['revision']
        if 'check' in data:log['checks'].append(dict(stage=v[1],**data['check']))
        return data
    def fresh():
        need(src.ticket(inventory(job))==menu,'Assignment sources changed')
    def request(role,body,schema):
        fresh()
        reviewer=role=='review'
        need(log['calls'].count(role)<(1 if role=='diagnose' else job['limit']),'Role budget exhausted')
        log['calls'].append(role)
        packet=dict(role=role,payload=body,schema=schema)
        packet['token']=freeze([job['contract'],len(log['calls']),packet])
        with tempfile.TemporaryDirectory(dir=scratch) as cwd:
            result=json.loads(run(job['reviewer' if reviewer else 'worker'],packet,wd=cwd,timeout=190))
        need(result.get('token')==packet['token'] and result.get('role')==role,'Unbound worker reply')
        log['usage'].append(dict(role=role,token=packet['token'],usage=result.get('usage',{})))
        fresh()
        return result['answer']
    log['stage']='selection'
    corpus=inventory(job);menu=src.ticket(corpus)
    need(menu['snapshot']==job['snapshot'],'Unapproved source snapshot')
    origin=None
    if 'traceOrigin' in job:
        import trace_origin
        origin=trace_origin.locate(job['traceOrigin'],corpus)
        log['traceOrigin']=origin
    ranked='diagnosis' in upgrades
    mapping=search(issue,corpus,ranked)
    tip=api('focus',mapping,'--rank') if ranked else api('focus',mapping)
    # Use approved paths only. Give the investigator context around exact hits.
    excerpts=[]
    for entry in tip['candidates']:
        text=corpus[entry['file']].splitlines()
        chunks=['\n'.join(text[max(0,h['line']-4):h['line']+5])[:750] for h in entry['hits']]
        excerpts.append([menu['files'].index(entry['file'])+1,entry['file'],chunks])
    schema=obj(files=dict(type='array',minItems=1,maxItems=3,items=dict(type='integer',minimum=1,maximum=len(menu['files']))),symbols=strings(),cause=string,trigger=string,expected=string,contrast=string,approach=string,alternative=string)
    discovery=dict(issue=issue,goal=goal,excerpts=excerpts,menu=list(enumerate(menu['files'],1)))
    if origin:discovery['traceOrigin']=origin
    if job.get('publicTrace'):
        from trace_scope import recurring
        trace=recurring(job['publicTrace'],corpus)
        discovery['traceOwners']=trace
        log['traceOwners']=trace
    if job.get('strategy')=='structural':
        need(job.get('challenge',{}).get('observations'),'Require independent behavior checks')
        import structural
        expected=[sys.executable,'-I','-B',str(here/'structural.py')]
        need(job['worker']==expected and 'codex-once' not in job['reviewer'],'Use the installed local structural worker')
        discovery['structuralDiagnosis']=structural.diagnosis(issue,corpus)
    if 'traceEvidence' in job:
        need(origin and 'strategy' not in job and not job.get('publicTrace'),'Require one approved trace origin')
        fresh()
        nav=trace_origin.route(origin,job['traceEvidence'],menu['files'])
        log['traceRouted']=True
    else:
        nav=request('diagnose',discovery,schema)
    need(set(nav)==set(schema['properties']),'Unexpected diagnostic response')
    files=src.select(corpus,menu,nav['files'])
    if origin:
        requested=list(files)
        anchors(nav,{f:corpus[f] for f in requested+[origin["file"]]})
        files=trace_origin.reserve(origin,files,nav['cause'])
        log['traceSelection']=dict(requested=requested,selected=list(files),displaced=[p for p in requested if p not in files])
        nav['symbols']=[origin['owner'],*nav['symbols']]
    query=issue+' '+nav['cause']+' '+nav['approach']
    links=owner_graph.inspect(corpus,files,nav['symbols'],query)
    for filename,symbols in links:
        if filename not in files:files.append(filename)
        nav['symbols'].extend(symbols)
    if job.get('followImports') is True:
        imports=owner_graph.imported_owners(corpus,files,nav['symbols'])
        for filename,symbols in imports:
            files.append(filename)
            nav['symbols'].extend(symbols)
        log['importedOwners']=imports
    log['dispatchLinks']=links
    original={f:corpus[f] for f in files}
    need(api('focus',dict(mapping,prior=tip),'--verify')['matched'],'Stale map')
    names,locations=anchors(nav,original)
    evidence={k:line(nav[k]) for k in ('cause','trigger','expected','contrast','approach','alternative')}
    need(evidence['approach']!=evidence['alternative'] and evidence['trigger']!=evidence['contrast'],'Indistinguishable alternatives or control')
    log.update(diagnosis=evidence,locations=locations,files=files,stage='baseline')
    for f,v in original.items():
        path=root/f;path.parent.mkdir(exist_ok=True,parents=True);path.write_text(v)
    git('init','-qb','repair')
    before=commit('Starting revision')
    acceptance=evidence['expected']
    dev('design',scope='project',team=True,goal=goal,accept=[acceptance,evidence['contrast']],alternatives=[evidence['approach'],evidence['alternative']],choice=0)
    dev('plan',tasks=[dict(id='repair',outcome=goal,files=files,tests=[name],check=acceptance,resources=['source'])])
    dev('approve',by=owner)
    base=job['baseline'];target=job['target']
    need(dev('run','baseline','--',*base)['check']['exit']==0,'Baseline failed')
    brief=dev('dispatch',assignments=[dict(id='repair',by='editor')])['packets'][0]
    (root/name).write_text(job['evidence'])
    log['stage']='red'
    red=dev('run','red','repair','--',*target,signal=signal)['check']
    need(red['exit']==1 and all((root/f).read_text()==v for f,v in original.items()),'Failure not reproduced on original')
    log['diagnosisProof']=freeze([menu['snapshot'],locations,evidence,red['output']])
    # The editor receives no grading assets or hidden test details.
    ctx=dict(task='repair',issue=issue,sources=[dict(file=k,source=v)for k,v in original.items()],selected=files)
    prior=api('repair',ctx,'--lean') if 'repair' in upgrades else api('repair',ctx)
    visible={k:src.focus(v,query,owner_graph.prioritize(v,names,query),88000//len(files))for k,v in original.items()}
    if origin:
        f=origin['file']
        log['stage']='context'
        if log.get('traceRouted'):
            # Send the full traced owner, plus imports and nearby declarations.
            lines=original[f].splitlines(True)
            lo=max(0,origin['start']-24)
            excerpt=''.join(lines[lo:origin['end']+12])
            if lo>40:excerpt=''.join(lines[:40])+'\n[omitted earlier source]\n'+excerpt
            visible[f]=excerpt
        visible[f]=trace_origin.include(origin,original[f],visible[f],88000//len(files))
    log['context']={k:dict(chars=len(v),digest=freeze(v))for k,v in visible.items()}
    recipe=job.get('tactic',{})
    callers=src.related(corpus,files,names,dict(radius=5,callers=10))
    support=owner_graph.support(corpus,files,query)
    log['reading']=[dict(file=k,method=method,digest=freeze(v))for k,method,v in support]
    editor=dict(readOnly=support,issue=issue,diagnosis=evidence,observedFailure=True,locations=locations,files=visible,callers=callers,tactic=recipe.get('guide',''))
    schema=json.loads((here/'edit24.json').read_text())
    log['stage']='edit'
    result=request('edit',editor,schema)
    log['proposals'].append(result)
    need(git('rev-parse','HEAD')==before and (root/name).read_text()==job['evidence'],'Workspace changed before edit')
    if result.get('decision')=='hold':
        need(result.get('edits')==[],'Conflicting hold and edits')
        line(result['missing_context'])
        log['stage']='context'
        raise ValueError('Editor requested context: '+line(result['missing_context']))
    need(1<=len(result['edits'])<=20,'Missing or excessive edits')
    proposal=src.apply(result,original)
    verdict=api('repair',dict(context=ctx,prior=prior,proposal=proposal),'--screen' if 'repair' in upgrades else '--check')
    if 'screen' in verdict:
        log['preflight']={k:verdict[k] for k in ('screen','notes','proposal')}
    need(verdict['action']=='test','No verified replacement')
    updated=original.copy()
    for op in proposal['edits']:
        file=op['file']
        need(updated[file].count(op['before'])==1,'Unclear owner')
        updated[file]=updated[file].replace(op['before'],op['after'],1)
    changes={k:src.digest(v) for k,v in updated.items() if v!=original[k]}
    need(changes=={x['file']:x['digest']for x in verdict['updated']} and changes,'Digest mismatch')
    need(any(ast.dump(ast.parse(original[k]))!=ast.dump(ast.parse(updated[k])) for k in changes),'No executable change')
    for f,v in updated.items():
        need((root/f).read_text()==original[f],'Stale editor context')
        if f in changes:
            compile(v,f,'exec');(root/f).write_text(v)
    head=commit('Proposed change')
    need(sorted(git('diff','--name-only',before,head).splitlines())==sorted([name,*changes]),'Scope breach')
    patch=git('diff','--no-ext-diff',before,head,'--',*changes)
    log.update(stage='target',changes=changes,patch=patch,commit=head)
    green=dev('run','green','repair','--',*target)['check']
    if green['exit']!=0:
        log['controlsAfterMiss']=sp.run(base,cwd=root,env=env,stdout=sp.DEVNULL,stderr=sp.DEVNULL,timeout=90).returncode==0
        raise ValueError('Defect remained')
    # Test the current controls independently before soliciting the review.
    # Final FMP verification still rechecks the exact reviewed tree.
    log['stage']='regression'
    log['controlsBeforeReview']=sp.run(base,cwd=root,env=env,stdout=sp.DEVNULL,stderr=sp.DEVNULL,timeout=90).returncode==0
    need(log['controlsBeforeReview'],'Regression before review')
    need(git('rev-parse','HEAD')==head and not git('status','--porcelain'),'Changed before review')
    challenge=None;questions=None
    if 'challenge' in job:
        # Supplied by the trusted operator for a new recovery only.
        log['stage']='challenge'
        extra=job['challenge']
        cmd=command(extra['command'])
        need(cmd!=base and cmd!=target,'Challenge needs a separate executable check')
        spec=Path(extra['script'])
        need(spec.is_absolute() and spec.read_bytes() and hashlib.sha256(spec.read_bytes()).hexdigest()==extra['sha256'],'Stale challenge')
        text=run(cmd+[str(spec)])
        need(hashlib.sha256(spec.read_bytes()).hexdigest()==extra['sha256'],'Challenge changed')
        need(git('rev-parse','HEAD')==head and not git('status','--porcelain'),'Challenge changed implementation')
        challenge=dict(objection=line(extra['objection']),executed=spec.read_text()[:2800],exit=0,proof=freeze([job['contract'],head,changes,extra['sha256'],text]))
        if 'observations' in extra:
            if 'examples' in extra:
                questions,examples=appeal.checked_examples(extra['observations'],extra['examples'],text)
                log['reviewExamples']=examples
            else:
                questions=appeal.questions(extra['observations'],text)
            log['observedBehavior']=extra['observations']
        log['challenge']=challenge
    log['stage']='review'
    need(len(patch)<=18000,'Require human review for this diff')
    reviewData=dict(issue=issue,patch=patch,sourceContext=git('diff','--unified=14',before,head,'--',*changes)[:6500],observed=dict(originalControlExit=0,originalDefectExit=red['exit'],expectedFailureObserved=True,patchedDefectExit=green['exit'],patchedControlExit=0))
    if log.get('preflight',{}).get('notes'):
        reviewData['investigateRisks']=log['preflight']['notes'][:8]
    if questions:
        # Neither the expected answers, executed test script nor actual results go to this reviewer.
        if 'examples' in extra:
            reviewData['sourceContext']=appeal.source_context(original,updated,changes)
            reviewData['executedExamples']=examples
            log['ownerContext']=freeze(reviewData['sourceContext'])
        predictions=request('review',dict(reviewData,predictions=questions),appeal.schema(questions))
        log['predictions']=predictions
        review=appeal.grade(predictions,extra['observations'])
    else:
        review=request('review',dict(reviewData,challenge=challenge),obj(matches=boolType,protected=boolType,reason=string,risk=string))
    need(set(review)=={'matches','protected','reason','risk'} and all(type(review[k])==bool for k in ('matches','protected')),'Incomplete review')
    log['review']=review
    need(git('rev-parse','HEAD')==head and not git('status','--porcelain'),'Work changed during review')
    for stage,key,field in [('spec','matches','reason'),('quality','protected','risk')]:
        ticket=dev('board',read=True)['active'][0]['token']
        dev('review',stage=stage,id='repair',by='independent',token=ticket,note=line(review[field]),**{'pass':review[key]})
        need(review[key],'Review requested changes')
    log['stage']='regression'
    need(dev('run','verify','--',*base)['check']['exit']==0,'Regression detected')
    log['stage']='branch'
    packet=dev('branch-packet',read=True)
    ok=(packet['head']==head and packet['base']==before and all(k in packet['patch'] for k in changes)
        and git('diff','--no-ext-diff',before,'--',*changes)==patch
        and not git('status','--porcelain') and (root/name).read_text()==job['evidence']
        and all(src.digest((root/f).read_text())==v for f,v in changes.items()))
    need(ok,'Revision, tests or patch changed')
    fresh()
    dev('branch-review',by='tree-audit',token=packet['token'],note='Current commit and bytes checked against independently reviewed patch',**{'pass':ok})
    dev('finish',decision='keep')
    receipt=dev('handoff',read=True)
    def receive():
        a=dev('verify-handoff',read=True,**receipt)
        need(a['matched'] and a['decision']=='accept_check' and a['permission'] is False,'Invalid Blood verdict')
    receive()
    source=root/next(iter(changes));content=source.read_bytes()
    source.write_bytes(content+b'\n# invalidated\n')
    try:receive()
    except ValueError as exc:
        need('stale' in str(exc).lower() or 'changed' in str(exc).lower(),'Unexpected receiver failure')
    else:raise ValueError('Accepted stale work')
    source.write_bytes(content)
    receive();fresh()
    log.update(stage='verified',staleRejected=True,receipt=receipt,verified=True)
boolType={'type':'boolean'}
if __name__=='__main__':
    start=time.monotonic()
    log=dict(stage='manifest',verified=False,permission=False,calls=[],checks=[],usage=[],proposals=[])
    try:
        job=json.load(sys.stdin)
        if sys.argv[3]=='--prepare':
            need('contract' not in job and 'snapshot' not in job,'Start with an unsealed manifest')
            job['snapshot']=src.ticket(inventory(job))['snapshot']
            job['contract']=freeze(job)
            print(pack(job))
            sys.exit(0)
        with tempfile.TemporaryDirectory()as t:conduct(job,log,Path(t).resolve(),sys.argv[1:3])
    except Exception as e:log['error']=str(e)[:240]
    log['feedback']=feedback.classify(log)
    if 'contract' in locals().get('job',{}) and 'recovery' in (job.get('retroPlus') or []) and log['stage']!='manifest':
        log['recovery']=feedback.route(log,log['feedback'])
    log['seconds']=time.monotonic()-start
    print(pack(log))
    sys.exit(0 if log['verified']else 2)
