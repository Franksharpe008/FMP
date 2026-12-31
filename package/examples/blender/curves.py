"""Synthetic Blender test. Allocates one temporary animated object per run."""
import bpy, math, time, json, sys, statistics, pathlib, struct, hashlib
def build(samples, method):
    obj = bpy.data.objects.new("FMP test only", None)
    action = bpy.data.actions.new("FMP test only")
    obj.animation_data_create().action = action
    try:
        start = time.perf_counter_ns()
        curve = action.fcurve_ensure_for_datablock(obj, "location", index=0)
        keys = curve.keyframe_points
        if method == 'bulk':
            keys.add(len(samples))
            keys.foreach_set('co', [v for xy in samples for v in xy])
        else:
            flags = {'FAST'} if method == 'fast' else set()
            for x,y in samples: keys.insert(x,y,options=flags)
        curve.update()
        elapsed = (time.perf_counter_ns()-start)*1e-6
        assert len(keys) == len(samples)
        points = [0.]*(len(samples)*2)
        keys.foreach_get('co',points)
        assert all(abs(points[2*i]-x)<1e-6 and abs(points[2*i+1]-y)<1e-5 for i,(x,y) in enumerate(samples))
        values = [curve.evaluate(frame+phase) for frame in range(len(samples)-1) for phase in (0,.25,.5,.75)]
        values.append(curve.evaluate(len(samples)-1))
        assert all(math.isfinite(v) for v in values)
        return elapsed,values
    finally:
        bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.actions.remove(action)
def run(size):
    samples=[(i,0.5*math.sin(i*.042)+math.cos(i*.003)*math.exp(-i/2000)) for i in range(size)]
    control=None
    times={k:[] for k in ['regular','fast','bulk']}
    for k in range(3):
        names=list(times)
        for method in names[k:]+names[:k]:
            elapsed,values=build(samples,method)
            if control is None: control=values
            worst=max(abs(a-b) for a,b in zip(values,control,strict=True))
            if worst > 1e-5: raise ValueError(f'{method}: drift {worst}')
            times[method].append(round(elapsed,6))
    med={k:statistics.median(v) for k,v in times.items()}
    print('result',size,med,flush=True)
    return dict(keys=size,samples=len(control),ms=times,medians=med,
        digest=hashlib.sha256(struct.pack('<%df'%len(control),*control)).hexdigest())
out=pathlib.Path(sys.argv[sys.argv.index('--')+1])
if out.exists(): raise FileExistsError(out)
for variant in ('regular','fast','bulk'): build([(0,0),(1,1),(2,0)],variant)
report={'version':bpy.app.version_string,'data':[run(n) for n in (240,720,2160,1440)]}
with out.open('x') as f: json.dump(report,f,indent=2)
