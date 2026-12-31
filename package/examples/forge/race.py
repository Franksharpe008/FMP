"""Process startup through MP4 completion. All validation is separate and identical."""
from pathlib import Path
import hashlib, json, statistics, subprocess as sp, sys, tempfile, shutil, time
from itertools import permutations

here=Path(__file__).resolve().parent

def race(cli, output, first=7, last=22, width=640, rounds=6):
    if output.exists(): raise FileExistsError(output)
    report=dict(range=[first,last],width=width,runs=[],units='ms')
    with tempfile.TemporaryDirectory(prefix='fmp-race-') as tmp:
        p=Path(tmp)
        for name in ('baseline','orbit'):
            shutil.copytree(here/'scene',p/name/'scene')
        src=p/'baseline/scene/render.mjs'
        text=src.read_text()
        if text.count('draw(width,height,f,true)')!=1: raise ValueError('Expected one switch')
        src.write_text(text.replace('draw(width,height,f,true)','draw(width,height,f,false)'))
        ref=None
        for i,order in enumerate(list(permutations(('baseline','orbit','direct')))[:rounds]):
            for name in order:
                path=p/f'{name}-{i}.mp4'
                command=(['node',str(here/'fast.mjs'),str(path),str(first),str(last),str(width)] if name=='direct'
                    else [str(cli),'render',name,str(path),'--from',str(first),'--to',str(last),'--width',str(width),'--mute'])
                start=time.perf_counter_ns()
                sp.run(command,cwd=p,stdout=sp.DEVNULL,check=True)
                elapsed=(time.perf_counter_ns()-start)/1e6
                data=path.read_bytes()
                decoded=sp.check_output(['ffmpeg','-v','error','-i',str(path),'-pix_fmt','rgb24','-f','rawvideo','-'])
                if ref is None: ref=(data,decoded)
                if len(decoded)!=width*(width*9//16)*3*(last-first+1) or decoded!=ref[1]:
                    raise ValueError('Decoded contents changed')
                report['runs'].append(dict(pair=i+1,variant=name,ms=elapsed,matched_frames=last-first+1,
                     identical=data==ref[0],sha256=hashlib.sha256(data).hexdigest()))
                print(i+1,name,round(elapsed,2),data==ref[0],flush=True)
        report['medians']={k:statistics.median(x['ms'] for x in report['runs'] if x['variant']==k)
            for k in ('baseline','orbit','direct')}
        report['ratios']={k:v/report['medians']['direct'] for k,v in report['medians'].items() if k!='direct'}
        print(report['medians'],report['ratios'])
        with output.open('x') as f: json.dump(report,f,indent=2)
if __name__=='__main__':
    race(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve(),*map(int,sys.argv[3:]))
