"""FMP optional offline recovery aid. Use a trusted, scrubbed public reproducer.
Pass frames as relative (path, function, line) triples and an approved source
dictionary. It returns candidate methods only, never an approval or an edit.
"""
from trace_origin import observation
from feedback import policy
def recurring(frames, sources):
    if not 3<=len(frames)<=2048: raise ValueError('Outside bounded trace')
    ids={}
    rows=[]
    for frame in frames:
        f,method,n=frame
        rows.append(dict(key=ids.setdefault((type(frame),*frame),len(ids)),file=f,method=method,
                         valid=f in sources and method.isidentifier() and type(n)==int and n>0))
    found=[observation(sources[frames[i][0]],*frames[i]) for i in policy('graph-loop',rows)]
    return [(r['file'],r['owner'],r['line']) for r in policy('graph-frame',dict(strict=False,rows=found))] if found else []
