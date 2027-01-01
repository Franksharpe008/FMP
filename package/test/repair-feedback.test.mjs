import {repairs} from './repair-api.mjs'
import {contracts} from './contracts.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {evolve,compareTrial} from '../skills/fmp/scripts/dev-evolve.mjs'
import {adapt} from '../skills/fmp/scripts/dev-cycle.mjs'
import {stamp} from '../skills/fmp/scripts/dev-workspace.mjs'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const run=body=>execFileSync('python3',['-B','-c',body],{cwd,encoding:'utf8'}).trim()
repairs(46,[
  "typed feedback cannot turn a hold, a stale reply or incomplete evidence into success",
  "read-only visitor hints are bounded and exclude editable files",
  "same method in many classes selects the one tied to the report"
])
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
 return r
}
contracts(63,[
 "missing implementation and reviewer veto lead to different, bounded recovery paths",
 "review block prevents promotion despite other qualifying fresh improvements",
 ...["hold","veto","good"].map(x=>"conductor preserves inherited dispatch and patch context on "+x)
],t=>({evolve,adapt,compareTrial,stamp,run:mode=>isolated(t,mode)}))
