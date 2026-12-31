"""Repeat a paired GreenLight Forge export in a temporary workspace."""
from pathlib import Path
import json, shutil, statistics, subprocess, sys, tempfile, time, hashlib

def main():
    cli = Path(sys.argv[1]).resolve()
    out = Path(sys.argv[2]).resolve()
    if out.exists():
        raise FileExistsError(out)
    report = dict(range=[7, 22], width=640, runs=[])
    with tempfile.TemporaryDirectory(prefix='fmp-export-') as tmp:
        root = Path(tmp)
        for name in ('baseline','orbit'):
            shutil.copytree(Path(__file__).parent/'scene', root/name/'scene')
        source = root/'baseline/scene/render.mjs'
        code = source.read_text()
        if code.count('draw(width,height,f,true)') != 1:
            raise ValueError('Expected one bounds switch')
        source.write_text(code.replace('draw(width,height,f,true)', 'draw(width,height,f,false)'))
        reference = None
        for pair in range(3):
            names = ('baseline','orbit')
            for name in names[::(-1 if pair%2 else 1)]:
                path = root/f'{name}-{pair}.mp4'
                start = time.perf_counter()
                subprocess.run([str(cli),'render',name,str(path),'--from','7','--to','22',
                    '--width','640','--mute'], cwd=root, stdout=subprocess.DEVNULL, check=True)
                seconds = time.perf_counter() - start
                # Compare complete decoded frame bytes and retain a per-frame digest for audit.
                decoded = subprocess.check_output(['ffmpeg','-v','error','-i',str(path),
                    '-map','0:v:0','-pix_fmt','rgb24','-f','rawvideo','-'])
                n = 640*360*3
                if len(decoded) != 16*n:
                    raise ValueError('Unexpected decoded size')
                if reference is None:
                    reference = decoded
                    report['frameSHA256'] = [hashlib.sha256(decoded[i:i+n]).hexdigest()
                        for i in range(0,len(decoded),n)]
                if decoded != reference or len(set(report['frameSHA256'])) != 16:
                    raise ValueError('Frame mismatch or repeated image')
                report['runs'].append(dict(variant=name,seconds=seconds,matched_frames=16))
                print(name,round(seconds,4),flush=True)
    def median(name):
        return statistics.median(r['seconds'] for r in report['runs'] if r['variant']==name)
    report['ratio'] = median('baseline') / median('orbit')
    with out.open('x') as stream:
        json.dump(report,stream,indent=2)
    print('Export ratio',report['ratio'])

if __name__=='__main__':
    main()
