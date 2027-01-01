"""Explicitly enabled FMP worker transport. No implicit provider fallback."""
import json,sys,time,os,tempfile,subprocess as sp,shutil
from pathlib import Path
from urllib.request import Request,build_opener,ProxyHandler,HTTPRedirectHandler
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):return None
sys.path.insert(0,str(Path(__file__).resolve().parent))
from feedback import policy
def local(model,prompt,schema):
    body=dict(model=model,stream=False,think=False,format=schema,prompt=prompt,options=dict(temperature=0,num_ctx=12288,num_predict=900))
    r=Request('http://127.0.0.1:11434/api/generate',data=json.dumps(body).encode(),headers={'Content-Type':'application/json'})
    with build_opener(ProxyHandler({}),NoRedirect).open(r,timeout=120)as f:result=json.load(f)
    if not result.get('done') or result.get('done_reason')=='length':raise ValueError('Local response incomplete')
    return json.loads(result['response']),dict(input_tokens=result.get('prompt_eval_count'),output_tokens=result.get('eval_count'))
def remote(model,prompt,schema,effort):
    if len(prompt.encode())>145000:raise ValueError('Input over budget')
    with tempfile.TemporaryDirectory()as d:
        here=Path(d)
        fmt=here/'schema.json';final=here/'reply.json'
        fmt.write_text(json.dumps(schema))
        cmd=['codex','exec','--ephemeral','--ignore-user-config','--skip-git-repo-check','--sandbox','read-only']
        for feature in ['apps','plugins','shell_tool','unified_exec','shell_snapshot']:cmd+=['--disable',feature]
        cmd+=['-c','web_search="disabled"','-c','model_reasoning_effort="'+effort+'"','-m',model,'--output-schema',str(fmt),'-o',str(final),'--json','-']
        p=sp.run(cmd,cwd=d,input=prompt,text=True,capture_output=True,timeout=150)
        events=[json.loads(l)for l in p.stdout.splitlines()if l.startswith('{')]
        stats=[e['usage']for e in events if e.get('type')=='turn.completed' and e.get('usage')]
        items={e['item']['type'] for e in events if 'item'in e and 'type' in e['item']}
        if p.returncode or len(stats)!=1 or not final.exists() or items-{'reasoning','agent_message','plan'}:
            raise ValueError('Missing response or incomplete usage record')
        return json.loads(final.read_text()),stats[0]
if __name__=='__main__':
    provider,model=sys.argv[1:]
    job=json.load(sys.stdin);role=job['role']
    payload=job['payload']
    predictions=role=='review' and 'predictions' in payload
    examples=predictions and 'executedExamples' in payload
    if predictions:
        q={f'q{i}':x['question']for i,x in enumerate(payload['predictions'])}
        if examples:
            payload=dict(issue=payload['issue'],patch=payload['patch'],after=payload['sourceContext'],checks=payload['observed'],separateExecutedExamples=payload['executedExamples'],questions=q)
        else:
            payload=dict(issue=payload['issue'],diff=payload['patch'],context=payload['sourceContext'],measurements=payload['observed'],questions=q)
    size=len(json.dumps(payload).encode()) if examples else 0
    plan=policy('role',dict(role=role,provider=provider,predictions=predictions,examples=examples,publicBytes=size))
    if plan['packet']!=('examples' if examples else 'predictions' if predictions else 'raw'):
        raise ValueError('Worker payload mismatch')
    if plan['review']:
        verdict=dict(type='string',enum=['REJECT','HOLD','PASS'])
        fields={'reason':{'type':'string'},'requirement':verdict,'risk':{'type':'string'},'preservation':verdict}
        job['schema']=dict(type='object',properties=fields,required=list(fields),additionalProperties=False)
    prompt=plan['prompt']+json.dumps(payload,ensure_ascii=False)
    start=time.monotonic()
    if provider=='local':answer,stats=local(model,prompt,job['schema'])
    elif provider=='codex-once' and role in ('edit','diagnose'):
        answer,stats=remote(model,prompt,job['schema'],plan['effort'])
    else:raise ValueError('No permitted provider')
    if predictions:
        stats['decisions']={k:answer[k]for k in ('requirement','preservation')}
    elif role=='review':
        stats['decisions']={k:answer[k]for k in ('requirement','preservation')}
        answer=dict(matches=answer['requirement']=='PASS',protected=answer['preservation']=='PASS',reason=answer['reason'],risk=answer['risk'])
    print(json.dumps(dict(role=role,token=job['token'],answer=answer,usage=dict(requested=model,provider=provider,seconds=time.monotonic()-start,**stats))))
