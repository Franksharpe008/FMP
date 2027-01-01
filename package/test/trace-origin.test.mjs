import {repairs} from './repair-api.mjs'
import {contracts} from './contracts.mjs'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,rmSync,realpathSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const py=execFileSync('python3',['-c','import sys;print(sys.executable)'],{encoding:'utf8'}).trim()
repairs(41,[
  "keep three files even when the diagnosed owner was omitted",
  "reject stale files, wrong owners, missing and invalid line numbers",
  "trace never broadens the approved inventory",
  "do not infer agreement from partial names or a different path",
  "nested frames must be unambiguous",
  "do not truncate a traced method"
])
function throughCli(t,mode) {
 const dir=realpathSync(mkdtempSync(join(tmpdir(),'fmp-frame-')))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const body='def cost(n):\n    return n + 1\n'
 const paths=['a.py','b.py','c.py','total.py']
 for(const name of paths)writeFileSync(join(dir,name),name==='total.py'?body:'def view(): return 1\n')
 const role=join(dir,'standin.py')
 writeFileSync(role,`import sys, json
p=json.load(sys.stdin)
if p['role']=='diagnose':
 a=dict(files=[1,2,3],cause='total.py:cost uses addition',symbols=['view'],trigger='cost(5)',expected='ten',contrast='one maps to two',approach='double',alternative='add twice')
elif p['role']=='edit':
 assert list(p['payload']['files'])==['total.py','a.py','b.py']
 assert 'return n + 1' in p['payload']['files']['total.py']
 a=dict(decision='propose',missing_context='',expected='ten',preserve='one',edits=[dict(file='total.py',before='n + 1',after='n * 2',owner='cost')])
else:
 assert sys.argv[-1]=='review' and 'n * 2' in p['payload']['patch']
 a=dict(matches=True,protected=sys.argv[1]!='reject',reason='correction',risk='boundary')
print(json.dumps(dict(role=p['role'],answer=a,token=p['token'])))`)
 const frame={file:'total.py',method:'cost',line:2,sha256:createHash('sha256').update(body).digest('hex')}
 if(mode==='stale')frame.sha256='0'.repeat(64)
 const job={root:dir,paths,traceOrigin:frame,issue:'cost should double its input',by:'test',goal:'accurate costs',allow:'isolated-repair',limit:1,worker:[py,role,mode],reviewer:[py,role,mode,'review'],baseline:[py,'-B','-c','from total import cost;assert cost(1)==2'],target:[py,'-B','-c','from total import cost;assert cost(5)==10,"price-incorrect"'],testPath:'proof.txt',evidence:'cost(5) is ten',signal:'price-incorrect'}
 function call(which,data){const p=spawnSync(process.execPath,[join(cwd,'fmp.mjs'),'dev','conduct',which],{input:JSON.stringify(data),encoding:'utf8'});assert.ok([0,2].includes(p.status),p.stderr);return JSON.parse(p.stdout)}
 const packet=call('--prepare',job)
 if(mode==='tamper')packet.traceOrigin.line=1
 const r=call('--run',packet)
 assert.equal(readFileSync(join(dir,'total.py'),'utf8'),body)
 return r
}
contracts(50,[
 "start to finish includes the omitted file and checks the final handoff",
 "trace does not override a review veto",
 ...["tamper","stale"].map(x=>"invalid trace stops before any agent call "+x)
],t=>({run:mode=>throughCli(t,mode)}))
