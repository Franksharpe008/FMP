// First Motion Protocol · Frank Sharpe · MIT
import {contracts} from './contracts.mjs'
import {setTimeout as delay} from 'node:timers/promises'
import {readFileSync} from 'node:fs'
import {canReuse} from '../skills/fmp/scripts/engine.mjs'
import {createWorkflow,plan,choosePath} from '../skills/fmp/scripts/workflow.mjs'
const amount=(i,d)=>i.n+Object.values(d).reduce((n,v)=>n+v.n,0)
contracts(6,[
 "Blood requires check, scope match and cost headroom",
 "plan compares revisions without executing file content",
 "reuse requires fresh checks, with private cache and transitive invalidation",
 "changing profile, environment or project and effect dependencies force rebuilds",
 "invalid saved value invalidates its descendants and a failed rebuild cannot pass",
 "reject malformed plans before any build, including circular dependencies",
 "no cross-session sharing or concurrent cache mutation",
 "explicit immutable mode protects nested results across edits",
 "only matching measured routes can displace the current path",
 "a faster average cannot hide an expensive case",
 "route through the CLI is read only and accepts a real record"
],()=>{
 let spec,run,pending,last,checks=0
 return {
  reuse:a=>canReuse(...a),nonfinite:a=>canReuse(...a,Infinity,0),
  setup:({task,options})=>{
   spec=task;run=options?createWorkflow(options):createWorkflow()
   for(const s of spec.steps){
    s.build=async(i,d)=>{await delay(5);return {n:amount(i,d)}}
    s.verify=(v,i,d)=>v.n===amount(i,d)
   }
   return null
  },
  run:()=>run(spec).then(x=>last=x),plan:()=>plan(spec),
  count:()=>checks,check:n=>{spec.steps[0].verify=v=>{checks++;return v.n===n};return null},
  retry:n=>{spec.steps[0].verify=()=>++checks===n;return null},
  mutate:n=>{try{return last.outputs.a.n=n}catch(e){if(e instanceof TypeError)return 'TypeError';throw e}},
  scope:([k,v])=>spec[k]=v,step:([i,k,v])=>spec.steps[i][k]=v,
  input:n=>spec.steps[1].input.n=n,map:()=>spec.steps[2].input=new Map(),
  trap:()=>{spec.steps[0].build=()=>{throw Error('must not run')};return null},
  begin:()=>{pending=run(spec);return null},finish:()=>pending,fresh:()=>createWorkflow()(spec),
  fixture:k=>JSON.parse(readFileSync(new URL('../examples/routing/'+k+'.json',import.meta.url))),
  choose:({scope,record})=>choosePath(scope,record)
 }
},{cli:['plan','examples/plan.json','examples/revision.json'],route:['route','examples/routing/scope.json','examples/routing/record.json']})
