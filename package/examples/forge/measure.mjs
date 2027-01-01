import {advise} from '../../skills/fmp/scripts/advisor.mjs'
import {draw} from './scene/render.mjs'
import {assess,digest} from '../../skills/fmp/scripts/engine.mjs'
import {writeFileSync} from 'node:fs'
import {deepEqual} from 'node:assert/strict'
const measure=(w,h,f,clip)=>{
  const start=performance.now(),pixels=draw(w,h,f,clip)
  return {ms:performance.now()-start,pixels}
}
const {trial,frames,order}=advise(534,'null')
for(const flag of [true,false]) draw(128,72,1,flag)
for(const [index,[w,h,f]] of frames.entries()){
  const runs=[]
  for(const first of order){
    const left=measure(w,h,f,first),right=measure(w,h,f,!first)
    const [base,trial]=first?[right,left]:[left,right]
    deepEqual(base.pixels,trial.pixels)
    runs.push({before:digest(base.pixels),after:digest(trial.pixels),beforeMs:base.ms,afterMs:trial.ms})
  }
  const {row,fresh,before,after}=advise(534,JSON.stringify({index,runs}))
  if(fresh)trial.fresh=row
  else trial.cases.push(row)
  console.log(w,h,f,before.toFixed(2),after.toFixed(2),(before/after).toFixed(2))
}
console.log(assess(trial).decision)
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(trial,null,2)+'\n',{flag:'wx'})
