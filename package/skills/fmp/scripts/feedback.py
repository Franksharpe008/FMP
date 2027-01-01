"""Local bindings for the Blood worker and repair decision policies."""
import json,os,shutil,subprocess,unicodedata
from pathlib import Path

def policy(kind,fields,node=None):
    host=node or shutil.which('node')
    if not host:raise ValueError('FMP requires Node.js')
    env={k:v for k,v in os.environ.items() if k in ('PATH','SystemRoot','SYSTEMROOT','WINDIR')}
    script=Path(__file__).resolve().with_name('worker-policy.mjs')
    data=subprocess.check_output([host,str(script),kind],input=json.dumps(fields).encode(),env=env,timeout=15)
    reply=json.loads(data)
    if isinstance(reply,dict) and 'error' in reply:raise ValueError(reply['error'])
    return reply

def decision(row,observed=None,node=None):
    proposals=row.get('proposals') or []
    draft=proposals[0] if len(proposals)==1 and isinstance(proposals[0],dict) else {}
    review=row['review'] if isinstance(row.get('review'),dict) else {}
    # Preserve the host's Unicode digit rules for localized timeout durations.
    message=''.join(str(unicodedata.digit(c,c)) for c in str(row.get('error','')))
    obs=dict(stage=row.get('stage') or '',error=message,calls=bool(row.get('calls')),
             verified=row.get('verified') is True,staleRejected=row.get('staleRejected') is True,receipt=bool(row.get('receipt')),
             empty=proposals==[{}],hold=draft.get('decision')=='hold' and draft.get('edits')==[],
             requested=bool(str(draft.get('missing_context','')).strip()),
             veto=any(review.get(k) is False for k in ('matches','protected')))
    if 'controlsAfterMiss' in row:obs['controls']=bool(row['controlsAfterMiss'])
    if observed:obs['overrideState']=observed['state']
    return policy('feedback',obs,node)

def classify(row):return decision(row)['feedback']
def route(row,observed=None):return decision(row,observed)['recovery']
