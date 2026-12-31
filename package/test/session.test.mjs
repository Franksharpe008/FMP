import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {mkdtempSync,writeFileSync,existsSync,rmSync} from 'node:fs'
import {spawnSync,execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
const cli=fileURLToPath(new URL('../skills/fmp/scripts/fmp.mjs',import.meta.url))
test('a trusted session allows only locally declared tests and rejects stale writes',t=>{
 const sandbox=mkdtempSync(join(tmpdir(),'fmp-test-'))
 t.after(()=>rmSync(sandbox,{recursive:true,force:true}))
 const opts={cwd:sandbox,encoding:'utf8',env:{PATH:process.env.PATH,HOME:sandbox,FMP_HOME:join(sandbox,'private'),GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'}}
 execFileSync('git',['init','-qb','work'],opts)
 writeFileSync(join(sandbox,'.gitignore'),'private/\n')
 execFileSync('git',['add','.gitignore'],opts)
 execFileSync('git',['-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','test'],opts)
 const records=[]
 const push=(args,input={})=>records.push(JSON.stringify({args,input}))
 push(['design'],{team:true,scope:'project',revision:0,goal:'Scope tasks',alternatives:['Check price','Check invoice'],choice:0,accept:['Test approval']})
 push(['plan'],{revision:1,tasks:[{id:'price',outcome:'Preserve values',files:['price.js'],tests:['test.js'],check:'Check zero'}]})
 push(['approve'],{revision:2,by:'lead'})
 push(['run','baseline','--',process.execPath,'-e',"require('node:fs').writeFileSync('forbidden','bad')"],{revision:3})
 push(['run','baseline','--',process.execPath,'--version'],{revision:3})
 push(['run','baseline','--',process.execPath,'--version'],{revision:3})
 records.push('bad-json')
 push(['isolate','copy'],{revision:4})
 push(['board'])
 const result=spawnSync(process.execPath,[cli,'dev','session',JSON.stringify([[process.execPath,'--version']])],{...opts,input:records.join('\n')+'\n'})
 assert.equal(result.status,0,result.stderr)
 const rows=result.stdout.trim().split('\n').map(s=>JSON.parse(s))
 assert.equal(rows[3].state,'rejected')
 assert.equal(rows[4].result.phase,'build')
 assert.equal(rows[5].state,'rejected')
 assert.equal(rows[6].state,'rejected')
 assert.equal(rows[7].state,'rejected')
 assert.equal(rows[8].result.revision,4)
 assert.ok(!existsSync(join(sandbox,'forbidden')))
})
