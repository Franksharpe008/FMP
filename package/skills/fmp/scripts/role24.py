"""Explicitly enabled FMP worker transport. No implicit provider fallback."""
import json,sys,time,tempfile,subprocess as sp
from pathlib import Path
from urllib.request import Request,build_opener,ProxyHandler,HTTPRedirectHandler
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):return None
sys.path.insert(0,str(Path(__file__).resolve().parent))
from feedback import policy
def local(model,prompt,schema,plan):
    body=dict(model=model,stream=False,think=False,format=schema,prompt=prompt,options=plan['options'])
    r=Request('http://127.0.0.1:11434/api/generate',data=json.dumps(body).encode(),headers={'Content-Type':'application/json'})
    with build_opener(ProxyHandler({}),NoRedirect).open(r,timeout=120)as f:result=json.load(f)
    if not result.get('done') or result.get('done_reason')=='length':raise ValueError('Local response incomplete')
    return json.loads(result['response']),dict(input_tokens=result.get('prompt_eval_count'),output_tokens=result.get('eval_count'))
def remote(model,prompt,schema,plan):
    if len(prompt.encode())>145000:raise ValueError('Input over budget')
    with tempfile.TemporaryDirectory()as d:
        here=Path(d)
        fmt=here/'schema.json';final=here/'reply.json'
        fmt.write_text(json.dumps(schema))
        cmd=['codex',*plan['flags'],'-m',model,'--output-schema',str(fmt),'-o',str(final),'--json','-']
        p=sp.run(cmd,cwd=d,input=prompt,text=True,capture_output=True,timeout=150)
        events=[json.loads(l)for l in p.stdout.splitlines()if l.startswith('{')]
        stats=[e['usage']for e in events if e.get('type')=='turn.completed' and e.get('usage')]
        items={e['item']['type'] for e in events if 'item'in e and 'type' in e['item']}
        if p.returncode or len(stats)!=1 or not final.exists() or items-set(plan['items']):
            raise ValueError('Missing response or incomplete usage record')
        return json.loads(final.read_text()),stats[0]
if __name__=='__main__':
    provider,model=sys.argv[1:]
    job=json.load(sys.stdin);role=job['role']
    payload=job['payload']
    view=payload if role=='review' and 'predictions' in payload else {}
    plan=policy('repair-transport',dict(role=role,provider=provider,view=view))
    packet=plan['packet']
    payload=plan.get('payload',payload)
    if 'schema' in plan:job['schema']=plan['schema']
    if packet=='examples' and len(json.dumps(payload).encode())>20000:raise ValueError('Review packet exceeds budget')
    if 'prompt' not in plan:raise ValueError('No permitted provider')
    prompt=plan['prompt']+json.dumps(payload,ensure_ascii=False)
    start=time.monotonic()
    if provider=='local':answer,stats=local(model,prompt,job['schema'],plan)
    elif provider=='codex-once' and role in ('edit','diagnose'):
        answer,stats=remote(model,prompt,job['schema'],plan)
    else:raise ValueError('No permitted provider')
    if role=='review':
        result=policy('review-answer',dict(packet=packet,answer=answer))
        answer=result['answer']
        stats['decisions']=result['decisions']
    print(json.dumps(dict(role=role,token=job['token'],answer=answer,usage=dict(requested=model,provider=provider,seconds=time.monotonic()-start,**stats))))
