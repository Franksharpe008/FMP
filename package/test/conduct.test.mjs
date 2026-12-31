import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync,readFileSync,realpathSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync,execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
const py=execFileSync('python3',['-c','import sys;print(sys.executable)'],{encoding:'utf8'}).trim()
function run(t,mode){
 const dir=realpathSync(mkdtempSync(join(tmpdir(),'fmp-roles-')))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const input=join(dir,'price.py'),original='class Price:\n    def quote(self, n):\n        return n + 1\n'
 writeFileSync(input,original)
 const file=join(dir,'role.py')
 writeFileSync(file,`import sys, json
from pathlib import Path
mode=sys.argv[1]
p=json.load(sys.stdin)
if p['role']=='diagnose':
 a=dict(files=[1],cause='Adds one when quantity should be doubled',symbols=['quote'],trigger='quote of 5',expected='10',contrast='quote of one remains two',approach='Change calculation',alternative='Normalize after calculation')
 if mode=='invented':a['symbols']=['gone']
 if mode=='outside':a['files']=[2]
elif p['role']=='edit':
 assert p['payload']['observedFailure']
 a=dict(decision='propose',missing_context='',expected='double',preserve='one',edits=[dict(file='price.py',before='n + 1',after='n * 2' if mode!='miss' else 'n * 3',owner='quote')])
else:
 assert sys.argv[2]=='review' and 'patch' in p['payload'] and 'diagnosis' not in p['payload']
 a=dict(matches=mode!='reject',protected=mode!='risk',reason='Examined change',risk='Checked alternate')
print(json.dumps(dict(token=p['token']if mode!='stale'else 'bad',role=p['role'],answer=a)))`)
 const script="from price import Price; assert Price().quote(5)==10, 'wrong-price'"
 const job={root:dir,paths:['price.py'],issue:'Price.quote should double the supplied n',by:'local-test',goal:'Keep quantity pricing accurate',allow:'isolated-repair',limit:1,worker:[py,file,mode],reviewer:[py,file,mode,'review'],baseline:[py,'-B','-c','from price import Price; assert Price().quote(1)==2'],target:[py,'-B','-c',mode==='wrong-red'?'raise ValueError("other")':script],testPath:'proof.txt',evidence:'quote(5) must equal 10',signal:'wrong-price'}
 const call=(flag,x)=>{const r=spawnSync(process.execPath,[cli,'dev','conduct',flag],{input:JSON.stringify(x),encoding:'utf8'});assert.ok(r.stdout,r.stderr);return JSON.parse(r.stdout)}
 const packet=call('--prepare',job)
 assert.ok(packet.contract,JSON.stringify(packet))
 if(mode==='scope')packet.goal='altered'
 if(mode==='replace')writeFileSync(input,original+'# Changed\n')
 const result=call('--run',packet)
 assert.equal(readFileSync(input,'utf8'),original+(mode==='replace'?'# Changed\n':''))
 assert.equal(result.permission,false)
 return result
}
test('independent review, real tests, short owner, isolated patch and Blood receipt',t=>{
 const r=run(t,'good')
 assert.equal(r.verified,true,JSON.stringify(r))
 assert.equal(r.staleRejected,true)
 assert.deepEqual(r.calls,['diagnose','edit','review'])
 assert.deepEqual(r.checks.map(x=>x.stage),['baseline','red','green','verify'])
})
for(const [name,count,phase] of [['scope',0,'manifest'],['replace',0,'selection'],['invented',1,'selection'],['outside',1,'selection'],['stale',1,'selection'],['wrong-red',1,'red'],['reject',3,'review'],['risk',3,'review'],['miss',2,'target']]){
 test('stop on '+name,t=>{
  const r=run(t,name)
  assert.equal(r.verified,false)
  assert.equal(r.calls.length,count,JSON.stringify(r))
  assert.equal(r.stage,phase,JSON.stringify(r))
  assert.ok(!r.receipt)
 })
}
