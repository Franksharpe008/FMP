"""Process startup through MP4 completion. All validation is separate and identical."""
from pathlib import Path
import hashlib, json, statistics, subprocess as sp, sys, tempfile, shutil, time
from itertools import permutations

here=Path(__file__).resolve().parent

def exports(cli,output,first,last,width,rounds,paired):
    if output.exists(): raise FileExistsError(output)
    names=('baseline','orbit')
    if paired:
        orders=[names[::-1] if i%2 else names for i in range(rounds)]
        clock=time.perf_counter
        mapping=['-map','0:v:0']
    else:
        orders=list(permutations((*names,'direct')))[:rounds]
        clock=time.perf_counter_ns
        mapping=[]
    report=dict(range=[first,last],width=width,runs=[])
    if not paired: report['units']='ms'
    frames=last-first+1
    size=width*(width*9//16)*3
    with tempfile.TemporaryDirectory(prefix='fmp-export-' if paired else 'fmp-race-') as tmp:
        p=Path(tmp)
        for name in names:
            shutil.copytree(here/'scene',p/name/'scene')
        src=p/'baseline/scene/render.mjs'
        text=src.read_text()
        if text.count('draw(width,height,f,true)')!=1:
            raise ValueError('Expected one bounds switch' if paired else 'Expected one switch')
        src.write_text(text.replace('draw(width,height,f,true)','draw(width,height,f,false)'))
        ref=None
        for i,order in enumerate(orders):
            for name in order:
                path=p/f'{name}-{i}.mp4'
                if paired: start=clock()
                command=(['node',str(here/'fast.mjs'),str(path),str(first),str(last),str(width)] if name=='direct'
                    else [str(cli),'render',name,str(path),'--from',str(first),'--to',str(last),'--width',str(width),'--mute'])
                if not paired: start=clock()
                sp.run(command,cwd=p,stdout=sp.DEVNULL,check=True)
                elapsed=clock()-start
                data=None if paired else path.read_bytes()
                decoded=sp.check_output(['ffmpeg','-v','error','-i',str(path),*mapping,'-pix_fmt','rgb24','-f','rawvideo','-'])
                if len(decoded)!=size*frames:
                    raise ValueError('Unexpected decoded size' if paired else 'Decoded contents changed')
                if ref is None:
                    ref=decoded
                    reference=data
                    if paired:
                        report['frameSHA256']=[hashlib.sha256(decoded[j:j+size]).hexdigest() for j in range(0,len(decoded),size)]
                if paired:
                    if decoded!=ref or len(set(report['frameSHA256']))!=frames:
                        raise ValueError('Frame mismatch or repeated image')
                    report['runs'].append(dict(variant=name,seconds=elapsed,matched_frames=frames))
                    print(name,round(elapsed,4),flush=True)
                else:
                    if decoded!=ref: raise ValueError('Decoded contents changed')
                    ms=elapsed/1e6
                    report['runs'].append(dict(pair=i+1,variant=name,ms=ms,matched_frames=frames,
                        identical=data==reference,sha256=hashlib.sha256(data).hexdigest()))
                    print(i+1,name,round(ms,2),data==reference,flush=True)
    def median(name):
        return statistics.median(x['seconds' if paired else 'ms'] for x in report['runs'] if x['variant']==name)
    if paired:
        report['ratio']=median('baseline')/median('orbit')
    else:
        medians=report['medians']={k:median(k) for k in (*names,'direct')}
        report['ratios']={k:medians[k]/medians['direct'] for k in names}
        print(medians,report['ratios'])
    with output.open('x') as f: json.dump(report,f,indent=2)
    if paired: print('Export ratio',report['ratio'])

def race(cli,output,first=7,last=22,width=640,rounds=6):
    exports(cli,output,first,last,width,rounds,False)

if __name__=='__main__':
    race(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve(),*map(int,sys.argv[3:]))
