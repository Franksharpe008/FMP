// Original CPU Orbit scene only. No dynamic project imports, external files or sound.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {assess,select} from '../../skills/fmp/scripts/engine.mjs'
import {draw,background} from './scene/render.mjs' 
const [out,first=7,last=22,size=640]=process.argv.slice(2)
const width=Number(size),height=width*9/16
if(!out || !out.endsWith('.mp4') || existsSync(out)) throw Error('Choose a new MP4 path')
const from=Number(first),to=Number(last)
if(![from,to,width,height].every(Number.isInteger)||from<0||to>95||to<from||width<32||width>1920||height%2)
  throw Error('Use frames 0–95 and an even 16:9 size of up to 1920 pixels wide')
// The checked file supplies evidence only. No code or command comes from it.
const record=JSON.parse(readFileSync(new URL('../evidence/forge-repeat.json',import.meta.url),'utf8'))
const card=select('Render Forge spheres on a CPU raster',[assess(record)])
const bounded=card?.id==='forge-bounds' && card.evidence.freshPassed===true
const dims=width+'x'+height
const filter='scale='+width+':'+height+':flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv'
const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-n','-f','rawvideo','-s:v',dims,'-pixel_format','rgba','-framerate','24','-i','pipe:0','-an','-vf',filter,'-c:v','libx264','-crf','15','-preset','veryfast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',resolve(out)],{stdio:['pipe','ignore','inherit']})
const exit=once(child,'close')
child.stdin.on('error', e=>{process.exitCode=1;console.error(e.message)})
const plate=background(width,height)
for(let f=from;f<=to;f++){
  const data=draw(width,height,f,bounded,plate)
  if(!child.stdin.write(data))await once(child.stdin,'drain')
}
child.stdin.end()
if((await exit)[0]!==0) throw Error('Export failed')
