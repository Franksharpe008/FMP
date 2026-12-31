import {draw} from './scene/render.mjs'
import {assess,digest} from '../../skills/fmp/scripts/engine.mjs'
import {writeFileSync} from 'node:fs'
import {deepEqual} from 'node:assert/strict'
const measure=(w,h,f,clip)=>{
  const start=performance.now(),pixels=draw(w,h,f,clip)
  return {ms:performance.now()-start,pixels}
}
const trial={id:'forge-bounds',tags:['forge','spheres','raster','render'],
  lesson:'For opaque CPU sphere rendering, intersect each sphere footprint with the viewport before testing pixels. Recheck edge pixels and a fresh camera angle.',
  cases:[]}
for(const flag of [true,false]) draw(128,72,1,flag)
for(const [w,h,f] of [[320,180,0],[640,360,27],[960,540,48],[704,396,81]]){
  const runs=[]
  for(let i=0;i<3;i++){
    const left=measure(w,h,f,i%2===0),right=measure(w,h,f,i%2!==0)
    const [base,trial]=i%2===0?[right,left]:[left,right]
    deepEqual(base.pixels,trial.pixels)
    runs.push({before:digest(base.pixels),after:digest(trial.pixels),beforeMs:base.ms,afterMs:trial.ms})
  }
  const c={id:'frame-'+f,input:[w,h,f],expected:runs[0].before,runs}
  if(f===81)trial.fresh=c
  else trial.cases.push(c)
  const med=k=>runs.map(r=>r[k]).sort((a,b)=>a-b)[1]
  console.log(w,h,f,med('beforeMs').toFixed(2),med('afterMs').toFixed(2),(med('beforeMs')/med('afterMs')).toFixed(2))
}
console.log(assess(trial).decision)
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(trial,null,2)+'\n',{flag:'wx'})
