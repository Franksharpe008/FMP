import {contracts,isolated,runCLI,fixtureInput} from './contracts.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const driver=fileURLToPath(new URL('./repair-api.py',import.meta.url))
const digest=s=>createHash('sha256').update(s).digest('hex')
export function repairs(id){
 contracts(id,{
   digest,
   check:q=>JSON.parse(execFileSync('python3',['-I','-B',driver],{input:JSON.stringify(q),encoding:'utf8'}))
 })
}

// The prepared packet stays inside the fixture. Only the prescribed negative
// controls may edit it. In particular, no test request can supply a command.
function python(local=false){
 const cwd=local?new URL('../skills/fmp/scripts/',import.meta.url):undefined
 const args=['-c','import sys;print(sys.executable)']
 if(local)args.unshift('-B')
 return execFileSync('python3',args,{cwd,encoding:'utf8'}).trim()
}
// The real child verifies the live request before returning its fixture data.
// Encode the data as a JSON string literal so it cannot supply Python code.
function worker(suite,mode){
 const replies=fixtureInput(suite,mode)
 return `import sys,json
suite=${suite}
assert sys.argv[1]==${JSON.stringify(mode)}
answers=json.loads(${JSON.stringify(JSON.stringify(replies))})
p=json.load(sys.stdin)
role=p['role']
if role=='edit':
 payload=p['payload']
 if suite==49: assert payload['observedFailure']
 elif suite==50:
  assert list(payload['files'])==['total.py','a.py','b.py']
  assert 'return n + 1' in payload['files']['total.py']
 else: assert '_render_Asset' in payload['files']['viewer.py']
elif role=='review':
 if suite==49: assert sys.argv[2]=='review' and 'patch' in p['payload'] and 'diagnosis' not in p['payload']
 elif suite==50: assert sys.argv[-1]=='review' and 'n * 2' in p['payload']['patch']
 else: assert p['payload']['patch'].endswith(' \\n')
token='bad' if suite==49 and sys.argv[1]=='stale' else p['token']
print(json.dumps(dict(role=role,answer=answers[role],token=token)))`
}
export function roleCases(suite,fixture,api={}){
 const py=suite===63?null:python()
 isolated(suite,({cwd})=>{
  let packet,file,source
  function call(flag,data){
   const p=runCLI(['dev','conduct',flag],JSON.stringify(data))
   assert.ok(p.stdout,p.stderr)
   return {status:p.status,body:JSON.parse(p.stdout)}
  }
  return {...api,
   prepare:({mode,issue,by,goal,evidence,signal})=>{
    assert(cwd&&!packet)
    const exe=py??python(true)
    const {files,script,baseline,target}=fixture
    const paths=Object.keys(files)
    const name=paths.at(-1) // The subject follows its support files.
    file=join(cwd,name);source=files[name]
    for(const path of paths)writeFileSync(join(cwd,path),files[path])
    const role=join(cwd,script)
    writeFileSync(role,worker(suite,mode))
    const args=py?[exe,role,mode]:[exe,'-B',role,mode]
    const traceOrigin=suite===50?{file:name,method:'cost',line:2,sha256:digest(source)}:undefined
    if(traceOrigin&&mode==='stale')traceOrigin.sha256='0'.repeat(64)
    const test=code=>[exe,'-B','-c',code]
    const runs={allow:'isolated-repair',limit:1,worker:args,reviewer:[...args,'review'],
      baseline:test(baseline),target:test(mode==='wrong-red'?'raise ValueError("other")':target)}
    const proof={testPath:'proof.txt',evidence}
    const request=suite===63?{paths,root:cwd,issue,goal,by,...runs,signal,...proof}:
     {root:cwd,paths,traceOrigin,issue,by,goal,...runs,...proof,signal}
    const {status,body}=call('--prepare',request)
    packet=body
    return {status,contract:!!packet?.contract}
   },
   run:change=>{
    assert(packet)
    if(change==='scope'&&suite===49)packet.goal='altered'
    else if(change==='replace'&&suite===49){source+='# Changed\n';writeFileSync(file,source)}
    else if(change==='tamper'&&suite===50)packet.traceOrigin.line=1
    else assert.equal(change,null)
    return call('--run',packet)
   },
   unchanged:()=>readFileSync(file,'utf8')===source
  }
 })
}
