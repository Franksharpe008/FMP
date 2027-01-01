"""FMP authorized isolated Python workflow. Runs trusted programs from a local manifest only."""
import sys,os,subprocess as sp,json,tempfile,ast,re,time
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import scope24 as src
from scope24 import pack,digest as freeze,sha
import owner_graph,feedback,appeal
def need(ok,cause):
    if not ok:raise ValueError(cause)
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
def search_terms(issue,node,enhanced=False,start=None):
    if start and (not isinstance(issue,str) or not issue):issue=' '
    title=issue.splitlines()[0]
    def lex(s):return re.findall(r'\w+|\s+|.',s.lower()) if start or enhanced else []
    trace=bool(re.search(r'Traceback \(most recent call last\)|\.py\s+in\s+\w+\(|File\s+["\x27][^\n]+\.py["\x27],\s*line\s+\d+',issue))
    query=dict(title=src.words(title),body=src.words(issue[:5000]),opening=lex(title),tokens=lex(issue[:6000]))
    return feedback.policy('repair-opening',dict(query=query,trace=trace,enhanced=bool(enhanced),start=start),node)
def search(issue,corpus,enhanced=False,node=None,plan=None):
    plan=plan or search_terms(issue,node,enhanced)
    title,words,forms=set(plan['title']),plan['words'],plan['forms']
    def observe(name):
        text=corpus[name]
        low=text.lower()
        matches={t for t in words if t in low}
        paths=matches & src.terms(name)
        return dict(matches=len(matches),titles=len(matches & title),paths=len(paths),both=len(paths & title),
                    declarations=sum(f in low for f in forms),mentioned=name in issue,
                    size=len(text.encode()) if text.strip() else 0)
    names=sorted(corpus)
    chosen=feedback.policy('rank',[observe(name) for name in names],node)
    need(type(chosen)==list and all(type(i)==int and 0<=i<len(names) for i in chosen),'Invalid source index')
    result=[dict(file=names[i],source=corpus[names[i]]) for i in chosen]
    return dict(issue=issue,task='repair',sources=result)
def anchors(nav,files):
    names=[s.split('.')[-1] for s in nav['symbols'] if re.fullmatch(r'[.\w]{2,100}',s)][:10]
    found=[]
    for name,text in files.items():
        found.extend([name,n.name,n.lineno]for n in src.members(text) if n.name in names)
    need(found,'Diagnosis lacks an existing definition')
    return names,found[:20]
def conduct(job,log,scratch,cli):
    need(job.get('allow')=='isolated-repair' and job['contract']==freeze({k:v for k,v in job.items() if k!='contract'}),'Wrong approval scope')
    need(job['limit']==1 and type(job['limit'])==int,'Bounded proposal limit required')
    need(job['worker']!=job['reviewer'],'Use a separate reviewer')
    for k in ('worker','reviewer','target','baseline'):command(job[k])
    need(job['target']!=job['baseline'],'Distinct controls required')
    def policy(rule,data):return feedback.policy('repair-'+rule,data,cli[0])
    issue=job['issue']
    extra=job.get('challenge') or {}
    options=dict(stages=job.get('retroPlus',[]),signal=job['signal'],challenge=bool(extra),remote='codex-once' in job['worker'],
                              examples='examples' in extra,observations='observations' in extra)
    opened=search_terms(issue,cli[0],start=dict(issue=issue,goal=job['goal'],owner=job['by'],options=options))
    modes=opened['session']
    facts=appeal.validated(extra['observations']) if 'observations' in extra else []
    name=job['testPath']
    need(re.fullmatch(r'[a-zA-Z][\w-]*\.(txt|json|py)',name) and name not in job['paths'],'Invalid test path')
    goal,owner=modes['goal'],modes['owner']
    need(goal and owner,'Invalid evidence')
    env={k:v for k,v in os.environ.items() if not k.startswith(('GIT_','FMP_')) and k not in ('NODE_OPTIONS','PYTHONPATH','PYTHONHOME')}
    env['FMP_HOME']=str(scratch/'state')
    env.update(opened['env'])
    root=scratch/'work';root.mkdir()
    def run(argv,x=None,codes=(0,),wd=root,timeout=110):
        p=sp.run(argv,text=True,input=pack(x) if x is not None else '',cwd=wd,env=env,capture_output=True,timeout=timeout)
        need(p.returncode in codes,'Process failed: '+str(Path(argv[0]).name)+' '+p.stderr[-220:])
        return p.stdout
    def git(*v):
        out=run(['git',*opened['git'],*v])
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
    def request(role,payload,schema):
        fresh()
        need(role not in log['calls'],'Role budget exhausted')
        log['calls'].append(role)
        packet=dict(role=role,payload=payload,schema=schema)
        packet['token']=freeze([job['contract'],len(log['calls']),packet])
        with tempfile.TemporaryDirectory(dir=scratch) as cwd:
            result=json.loads(run(job['reviewer' if role=='review' else 'worker'],packet,wd=cwd,timeout=190))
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
    mapping=search(issue,corpus,node=cli[0],plan=opened['terms'])
    tip=api('focus',mapping,*modes['focus'])
    # Use approved paths only. Give the investigator context around exact hits.
    candidates=[dict(file=c['file'],lines=corpus[c['file']].splitlines(),hits=[h['line'] for h in c['hits']]) for c in tip['candidates']]
    packet=policy('discovery',dict(issue=issue,goal=goal,paths=menu['files'],candidates=candidates,origin=origin))
    discovery=packet['payload']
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
        nav=request('diagnose',**packet)
    need(set(nav)==set(packet['schema']['properties']),'Unexpected diagnostic response')
    files=src.select(corpus,menu,nav['files'])
    if origin:
        anchors(nav,{f:corpus[f] for f in files+[origin["file"]]})
        log['traceSelection']=trace_origin.reservation(origin,files,nav['cause'])
        files=list(log['traceSelection']['selected'])
        nav['symbols']=[origin['owner'],*nav['symbols']]
    query=issue+' '+nav['cause']+' '+nav['approach']
    links=owner_graph.inspect(corpus,files,nav['symbols'],query)
    def expand(rows):
        for filename,symbols in rows:
            if filename not in files:files.append(filename)
            nav['symbols'].extend(symbols)
        return rows
    expand(links)
    if job.get('followImports') is True:
        log['importedOwners']=expand(owner_graph.imported_owners(corpus,files,nav['symbols']))
    log['dispatchLinks']=links
    original={f:corpus[f] for f in files}
    need(api('focus',dict(mapping,prior=tip),'--verify')['matched'],'Stale map')
    names,locations=anchors(nav,original)
    plan=policy('plan',dict(facts=nav,goal=goal,owner=owner,files=files,testPath=name,context=True,trace=origin))
    evidence=plan['evidence']
    log.update(diagnosis=evidence,locations=locations,files=files,stage='baseline')
    for f,v in original.items():
        path=root/f;path.parent.mkdir(exist_ok=True,parents=True);path.write_text(v)
    git('init','-qb','repair')
    before=commit('Starting revision')
    for action in ('design','plan','approve'):dev(action,**plan[action])
    base=job['baseline'];target=job['target']
    need(dev('run','baseline','--',*base)['check']['exit']==0,'Baseline failed')
    brief=dev('dispatch',**plan['dispatch'])['packets'][0]
    (root/name).write_text(job['evidence'])
    log['stage']='red'
    red=dev('run','red','repair','--',*target,signal=modes['signal'])['check']
    need(red['exit']==1 and all((root/f).read_text()==v for f,v in original.items()),'Failure not reproduced on original')
    log['diagnosisProof']=freeze([menu['snapshot'],locations,evidence,red['output']])
    # The editor receives no grading assets or hidden test details.
    ctx=dict(task='repair',issue=issue,sources=[dict(file=k,source=v)for k,v in original.items()],selected=files)
    prior=api('repair',ctx,*modes['prepare'])
    guide=plan['context']
    priorities=owner_graph.priorities(original.values(),names,query)
    visible={k:src.focus(v,query,hints,guide['budget']) for (k,v),hints in zip(original.items(),priorities,strict=True)}
    if origin:
        f=origin['file']
        log['stage']='context'
        if log.get('traceRouted'):
            lines=original[f].splitlines(True)
            visible[f]=''.join(lines[:guide['head']])+guide['separator']+''.join(lines[guide['start']:guide['stop']])
        visible[f]=trace_origin.include(origin,original[f],visible[f],guide['budget'])
    log['context']={k:dict(chars=len(v),digest=freeze(v))for k,v in visible.items()}
    support=owner_graph.support(corpus,files,query)
    log['reading']=[dict(file=k,method=method,digest=freeze(v))for k,method,v in support]
    editor=dict(readOnly=support,issue=issue,diagnosis=evidence,observedFailure=True,locations=locations,files=visible,
                callers=src.related(corpus,files,names,guide),tactic=job.get('tactic',{}).get('guide',''))
    schema=json.loads((here/'edit24.json').read_text())
    log['stage']='edit'
    result=request('edit',editor,schema)
    log['proposals'].append(result)
    need(git('rev-parse','HEAD')==before and (root/name).read_text()==job['evidence'],'Workspace changed before edit')
    step=src.edit_plan(result,original)
    if step['stop']:
        log['stage']='context'
        raise ValueError(step['stop'])
    proposal,updated=src.replacements(result,original,step['owners'])
    verdict=api('repair',dict(context=ctx,prior=prior,proposal=proposal),modes['check'])
    if 'screen' in verdict:
        log['preflight']={k:verdict[k] for k in ('screen','notes','proposal')}
    need(verdict['action']=='test','No verified replacement')
    changes={k:freeze(v) for k,v in updated.items() if v!=original[k]}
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
    passed=green['exit']==0
    if passed:log['stage']='regression'
    control=sp.run(base,cwd=root,env=env,stdout=sp.DEVNULL,stderr=sp.DEVNULL,timeout=90).returncode==0
    gate=policy('control',dict(target=passed,control=control))
    log[gate['field']]=control
    need(passed and control,gate['reason'])
    def unchanged(cause):need(git('rev-parse','HEAD')==head and not git('status','--porcelain'),cause)
    unchanged('Changed before review')
    challenge=None;observed={}
    if 'challenge' in job:
        # Supplied by the trusted operator for a new recovery only.
        log['stage']='challenge'
        extra=job['challenge']
        cmd=command(extra['command'])
        need(cmd!=base and cmd!=target,'Challenge needs a separate executable check')
        spec=Path(extra['script'])
        need(spec.is_absolute() and spec.read_bytes() and sha(spec.read_bytes())==extra['sha256'],'Stale challenge')
        text=run(cmd+[str(spec)])
        need(sha(spec.read_bytes())==extra['sha256'],'Challenge changed')
        unchanged('Challenge changed implementation')
        challenge=dict(objection=policy('lines',[extra['objection']])[0],executed=spec.read_text()[:2800],exit=0,proof=freeze([job['contract'],head,changes,extra['sha256'],text]))
        if facts:
            observed=appeal.observe(facts,text,extra.get('examples',...))
            if observed['examples']:log['reviewExamples']=observed['examples']
            log['observedBehavior']=extra['observations']
        log['challenge']=challenge
    log['stage']='review'
    need(len(patch)<=18000,'Require human review for this diff')
    if observed.get('examples'):
        context=appeal.source_context(original,updated,changes)
        log['ownerContext']=freeze(context)
    else:
        context=git('diff','--unified=14',before,head,'--',*changes)[:6500]
    packet=policy('reviewer',dict(red=red['exit'],green=green['exit'],notes=log.get('preflight',{}).get('notes') or [],
                                issue=issue,patch=patch,sourceContext=context,challenge=challenge,**observed))
    review=request('review',**packet)
    if facts:log['predictions']=review
    judged=policy('judge',dict(reply=review,facts=facts) if facts else dict(reply=review))
    log['review']=judged.get('review',review)
    unchanged('Work changed during review')
    for vote in judged['checks']:
        ticket=dev('board',read=True)['active'][0]['token']
        need(vote['note'],'Invalid evidence')
        dev('review',token=ticket,**vote)
        need(vote['pass'],'Review requested changes')
    log['stage']='regression'
    need(dev('run','verify','--',*base)['check']['exit']==0,'Regression detected')
    log['stage']='branch'
    packet=dev('branch-packet',read=True)
    ok=(packet['head']==head and packet['base']==before and all(k in packet['patch'] for k in changes)
        and git('diff','--no-ext-diff',before,'--',*changes)==patch
        and not git('status','--porcelain') and (root/name).read_text()==job['evidence']
        and all(freeze((root/f).read_text())==v for f,v in changes.items()))
    need(ok,'Revision, tests or patch changed')
    fresh()
    dev('branch-review',token=packet['token'],**judged['audit'],**{'pass':ok})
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
    outcome=feedback.decision(log,node=sys.argv[1])
    log['feedback']=outcome['feedback']
    if 'contract' in locals().get('job',{}) and 'recovery' in (job.get('retroPlus') or []) and log['stage']!='manifest':
        log['recovery']=outcome['recovery']
    log['seconds']=time.monotonic()-start
    print(pack(log))
    sys.exit(0 if log['verified']else 2)
