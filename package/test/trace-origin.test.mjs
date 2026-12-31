import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,rmSync,realpathSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/',import.meta.url))
const py=execFileSync('python3',['-c','import sys;print(sys.executable)'],{encoding:'utf8'}).trim()
const run=s=>execFileSync(py,['-B','-c',String.raw`
from trace_origin import *
src='class Cart:\n    def quote(self, n):\n        return n + 1\n'
path='p/backend.py'
corpus={path:src}
frame=dict(file=path,method='quote',line=3,sha256=hashlib.sha256(src.encode()).hexdigest())
origin=locate(frame,corpus)
def refuse(f,*args):
    try: f(*args)
    except ValueError: return
    raise AssertionError('unsafe frame accepted')
`+s],{cwd})
test('keep three files even when the diagnosed owner was omitted',()=>run(`
assert origin['owner']=='Cart.quote'
files=['ui.py','catalog.py','more.py']
assert reserve(origin,files,'Error in p/backend.py:quote input')==[path,*files[:2]]
assert reserve(origin,[path],'selected')==[path]
assert len(files)==3
`))
test('reject stale files, wrong owners, missing and invalid line numbers',()=>run(`
for p in [dict(sha256=''),dict(method='foo'),dict(line=True),dict(line=1),dict(line=999),dict(line=-1),dict(extra='x')]:
    refuse(locate,dict(frame,**p),corpus)
refuse(locate,frame,{path:src+'# new'})
`))
test('trace never broadens the approved inventory',()=>run(`
for bad in ('/tmp/a.py','../a.py','p/tests/a.py','test_a.py','p/a_test.py','p//a.py','p/./a.py','p/.git/test.py'):
    refuse(locate,dict(frame,file=bad),{bad:src})
refuse(locate,frame,{})
`))
test('do not infer agreement from partial names or a different path',()=>run(`
for cause in ('p/backend.py:quotes','other/p/backend.py:quote','p/backend.py.bak:quote','quote','p/backend.py',''):
    refuse(reserve,origin,['a.py'],cause)
`))
test('nested frames must be unambiguous',()=>run(String.raw`
nested='def outer():\n    def quote(n):\n        return n\n    return quote(1)\n'
refuse(locate,dict(frame,sha256=hashlib.sha256(nested.encode()).hexdigest()),{path:nested})
`))
test('do not truncate a traced method',()=>run(`
assert include(origin,src,'unrelated text',100)==src[src.index('    def'):]
assert include(origin,src,src,100)==src
refuse(include,origin,src,'',5)
`))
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
 assert.equal(r.permission,false)
 assert.equal(readFileSync(join(dir,'total.py'),'utf8'),body)
 return r
}
test('start to finish includes the omitted file and checks the final handoff',t=>{
 const r=throughCli(t,'ok')
 assert.ok(r.verified && r.staleRejected, JSON.stringify(r))
 assert.deepEqual(r.traceSelection.displaced,['c.py'])
 assert.deepEqual(r.calls,['diagnose','edit','review'])
})
test('trace does not override a review veto', t=>{
 const r=throughCli(t,'reject')
 assert.equal(r.stage,'review');assert.equal(r.verified,false)
})
for(const mode of ['tamper','stale']) test('invalid trace stops before any agent call '+mode, t=>{
 const r=throughCli(t,mode)
 assert.deepEqual(r.calls,[]);assert.equal(r.verified,false)
})
