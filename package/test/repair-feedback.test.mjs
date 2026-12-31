import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {evolve,compareTrial} from '../skills/fmp/scripts/dev-evolve.mjs'
import {adapt} from '../skills/fmp/scripts/dev-cycle.mjs'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const scope={project:'task',environment:'env',model:'model',evaluator:'test',version:'new'}
const run=body=>execFileSync('python3',['-B','-c',body],{cwd,encoding:'utf8'}).trim()
const build=states=>{
 const h={policy:'context',scope,goal:55,size:states.length,events:[]}
 for(const state of states){
  const a=evolve(h)
  h.events.push({scope:a.scope,policy:a.trial,state,case:'task'+h.events.length})
 }
 return h
}
test('missing implementation and reviewer veto lead to different, bounded recovery paths',()=>{
 const history=build(['missing-context','verified','review-blocked'])
 const prior=adapt({history,recoveries:[]})
 assert.equal(prior.method,'locate')
 assert.equal(prior.maxProposals,1)
 const after=adapt({history,recoveries:[{case:prior.case,state:'verified',revision:prior.revision}]})
 assert.equal(after.method,'counterexample')
 assert.equal(after.firstPass,1)
 assert.equal(after.firstPassHit,false)
 assert.equal(after.recovered,1)
 assert.equal(after.permission,false)
 assert.equal(after.credit,'recovery-only')
})
test('review block prevents promotion despite other qualifying fresh improvements',()=>{
 const h=build(['review-blocked','verified','verified','verified'])
 const cases=h.events.map((e,i)=>{
  const input=stamp([i]),arm=(version,state,ms)=>({version,state,input,ms,scope:e.scope})
  return {id:e.case,fresh:i>1,input,before:arm('old',i===0||i===2?'ineffective':'verified',20),after:arm('new',e.state,10)}
 })
 const d=compareTrial({baseline:'old',candidate:'new',scope,cases})
 assert.equal(d.keep,false)
 assert.equal(d.reason,'hold')
})
test('typed feedback cannot turn a hold, a stale reply or incomplete evidence into success',()=>{
 run(`from feedback import classify
def result(**r):
 x=classify(r)
 assert not x['automaticRetry'] and not x['permission']
 return x['state']
assert result(stage='context',error='Editor requested context: missing caller')=='missing-context'
assert result(stage='review',review={'protected':False},error='Review requested changes')=='review-blocked'
assert result(stage='review',error='Unbound worker reply')=='stale'
assert result(stage='review',error='Process timed out')=='interrupted'
assert result(stage='verified',verified=True)=='interrupted'
assert result(stage='target',error='Defect remained',controlsAfterMiss=True)=='wrong-behavior'`)
})
test('read-only visitor hints are bounded and exclude editable files',()=>{
 run(`from owner_graph import support
repo={'a.py':'class Invoice:pass','print/code.py':'def _print_Invoice(self,v): return v.price','print/log.py':'def _print(self,v): pass'}
h=support(repo,['print/log.py'],'print Invoice')
assert len(h)==1 and h[0][:2]==['print/code.py','_print_Invoice']
assert sum(len(t) for _,_,t in support({f'print/{n}.py':'def _print(self,v): return '+repr('x'*1200) for n in range(10)},[],'print Invoice',2100))<=2100
assert not support(repo,[],'sum prices')`)
})
test('same method in many classes selects the one tied to the report',()=>{
 run(`from scope24 import focus
text=''.join('class Unit%d:\\n    def estimate(self):\\n        return %d\\n'%(j,j) for j in range(180))
assert 'return 167' in focus(text,'Unit167.estimate', ['estimate'],1600)`)
})
import {mkdtempSync,writeFileSync,readFileSync,rmSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
function isolated(t,mode){
 const root=realpathSync(mkdtempSync(join(tmpdir(),'fmp-scope-')))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const py=run('import sys;print(sys.executable)')
 writeFileSync(join(root,'item.py'),'class Asset: pass\nclass Item(Asset): pass\n')
 const original='def _render_Asset(x):\n    return x+1\n\n'
 writeFileSync(join(root,'viewer.py'),original)
 writeFileSync(join(root,'actors.py'),`import sys,json
j=json.load(sys.stdin)
if j['role']=='diagnose':
 a=dict(files=[1],symbols=['Item'],trigger='viewer 4',contrast='viewer 1',cause='wrong offset',expected='8',approach='multiply by two',alternative='avoid offset')
elif j['role']=='edit':
 assert '_render_Asset' in j['payload']['files']['viewer.py']
 a=dict(decision='propose',expected='8',preserve='1 maps to 2',missing_context='',edits=[dict(file='viewer.py',owner='_render_Asset',before='x+1',after='x*2')])
 if sys.argv[1]=='hold':a.update(decision='hold',edits=[],missing_context='Need the parent caller')
else:
 assert j['payload']['patch'].endswith(' \\n')
 a=dict(matches=True,protected=sys.argv[1]!='veto',reason='examined output',risk='checked boundary')
print(json.dumps(dict(role=j['role'],answer=a,token=j['token'])))`)
 const worker=[py,'-B',join(root,'actors.py'),mode]
 const job={paths:['item.py','viewer.py'],root,issue:'viewer fails on Item',goal:'Fix viewer',by:'test',allow:'isolated-repair',limit:1,worker,reviewer:[...worker,'review'],baseline:[py,'-B','-c','import viewer; assert viewer._render_Asset(1)==2'],target:[py,'-B','-c','import viewer; assert viewer._render_Asset(4)==8, "mismatch"'],signal:'mismatch',testPath:'proof.txt',evidence:'4 maps to 8'}
 const call=(flag,data)=>{
  const r=spawnSync(process.execPath,[join(cwd,'fmp.mjs'),'dev','conduct',flag],{input:JSON.stringify(data),encoding:'utf8'})
  assert.ok(r.stdout,r.stderr)
  return JSON.parse(r.stdout)
 }
 const r=call('--run',call('--prepare',job))
 assert.equal(readFileSync(join(root,'viewer.py'),'utf8'),original)
 assert.equal(r.permission,false)
 assert.equal(r.feedback.automaticRetry,false)
 return r
}
for(const [mode,state] of [['hold','missing-context'],['veto','review-blocked'],['good','verified']]){
 test('conductor preserves inherited dispatch and patch context on '+mode,t=>{
  const r=isolated(t,mode)
  assert.equal(r.feedback.state,state,JSON.stringify(r))
  assert.equal(r.verified,mode==='good')
  assert.equal(r.calls.length,mode==='hold'?2:3)
  if(mode==='good')assert.ok(r.staleRejected)
  else assert.equal(r.receipt,undefined)
 })
}
