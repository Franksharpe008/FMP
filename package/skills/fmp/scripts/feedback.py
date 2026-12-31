"""Convert an observed workflow outcome into a bounded improvement event."""
def _invalidated(text):
    s=text.lower()
    return 'stale' in s or 'unbound' in s or 'changed' in s or 'scope breach' in s or 'wrong approval' in s or 'unapproved' in s

def classify(row):
    stage=row.get('stage')
    error=str(row.get('error',''))
    state='interrupted'
    if stage=='verified' and row.get('verified') is True and row.get('staleRejected') is True and row.get('receipt') and not error:
        state='verified'
    elif stage=='edit' and error=='Missing or excessive edits' and len(row.get('proposals',[]))==1 and row['proposals'][0].get('decision')=='hold' and row['proposals'][0].get('edits')==[] and str(row['proposals'][0].get('missing_context','')).strip():
        # Earlier versions represented a deliberate context request as an empty edit.
        state='missing-context'
    elif _invalidated(error):
        state='stale'
    elif stage=='review' and error=='Review requested changes' and any(row.get('review',{}).get(k) is False for k in ('matches','protected')):
        state='review-blocked'
    elif stage=='context' and (error.startswith('Editor requested context: ') or error=='Trace method exceeds context budget'):
        state='missing-context'
    elif stage=='target' and error=='Defect remained' and 'controlsAfterMiss' in row:
        state='wrong-behavior' if row['controlsAfterMiss'] else 'regression'
    elif stage=='regression' and error in ('Regression detected','Regression before review'):
        state='regression'
    elif stage=='edit' and error in ('Missing or excessive edits','No verified replacement','No executable change'):
        state='ineffective'
    elif stage=='selection' and error=='Stale trace origin':
        state='stale'
    elif stage=='selection' and error in ('Trace disagrees with selected source. Recheck diagnosis.','Trace origin does not identify one function','Expected one complete trace origin','Invalid trace origin','Diagnosis lacks an existing definition','Invalid selection','Need one supported source owner'):
        state='selection'
    return dict(state=state,permission=False,automaticRetry=False)

_routes={'wrong-behavior':'trace','regression':'protect','review-blocked':'objection',
         'missing-context':'scope','selection':'scope','ineffective':'anchor'}
def route(row,observed=None):
    """An inspection recommendation never authorizes a retry, change or receipt."""
    state=(observed or classify(row))['state']
    msg=str(row.get('error',''))
    phase=row.get('stage')
    step=_routes.get(state,'hold')
    if state=='interrupted' and phase in ('review','selection','edit') and row.get('calls'):
        if msg.startswith('Process failed:'):
            # The assertion is a worker-contract failure. Its text alone cannot prove the specific cause.
            if ("'tool_use' not in u['events']" in msg and "'error' not in u['events'] and msg" in msg and 'steps)' in msg and '^^^^' in msg):
                step='transport'
            elif 'timed out after ' in msg and msg.endswith((' s',' seconds')):
                tail=msg.rsplit('timed out after ',1)[-1].split(' ',1)[0]
                if tail.replace('.','',1).isdigit():step='transport'
            elif msg.endswith(('TimeoutError','no text')):step='transport'
        elif (phase=='edit' and msg=="'edits'" and row.get('proposals')==[{}]) or msg=='Unexpected diagnostic response':
            step='format'
        elif phase=='edit' and msg in ('Missing precise owner','Ambiguous or missing owner','Source mismatch'):step='anchor'
    return dict(next=step,permission=False,automaticRetry=False,verified=False)
