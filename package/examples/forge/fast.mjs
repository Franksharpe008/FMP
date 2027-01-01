// Original CPU Orbit scene only. No dynamic project imports, external files or sound.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {advise} from '../../skills/fmp/scripts/advisor.mjs'
import {assess,select} from '../../skills/fmp/scripts/engine.mjs'
import {draw,background} from './scene/render.mjs' 
const [out,first=7,last=22,size=640]=process.argv.slice(2)
if(!out || !out.endsWith('.mp4') || existsSync(out)) throw Error('Choose a new MP4 path')
const plan=advise(633,JSON.stringify([first,last,size].map(Number)))
if(typeof plan==='string')throw Error(plan)
const {width,height,from,to,encoding}=plan
// The checked file supplies evidence only. No code or command comes from it.
const record=JSON.parse(readFileSync(new URL('../evidence/forge-repeat.json',import.meta.url),'utf8'))
const card=select('Render Forge spheres on a CPU raster',[assess(record)])
const bounded=card?.id==='forge-bounds' && card.evidence.freshPassed===true
const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-n',...encoding,resolve(out)],{stdio:['pipe','ignore','inherit']})
const exit=once(child,'close')
child.stdin.on('error', e=>{process.exitCode=1;console.error(e.message)})
const plate=background(width,height)
for(let f=from;f<=to;f++){
  const data=draw(width,height,f,bounded,plate)
  if(!child.stdin.write(data))await once(child.stdin,'drain')
}
child.stdin.end()
if((await exit)[0]!==0) throw Error('Export failed')
