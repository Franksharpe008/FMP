import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd = fileURLToPath(new URL('.',import.meta.url))
for (const args of [['check'], ['test'], ['build','firstmove.verdict','--emit','cdylib',
  '--target','wasm32-unknown-unknown','--dev','--opt','3','--lto','off','-o','../skills/fmp/scripts/engine.wasm']])
  execFileSync(process.env.BLOOD || 'blood',args,{cwd,stdio:'inherit'})

const agent=fileURLToPath(new URL('../agent/',import.meta.url))
for(const args of [['check'],['test'],['build','agent.advise','--emit','cdylib',
  '--target','wasm32-unknown-unknown','--dev','--opt','3','--lto','off','-o','../skills/fmp/scripts/advisor.wasm']])
  execFileSync(process.env.BLOOD || 'blood',args,{cwd:agent,stdio:'inherit'})

// Only CLI scheduling needs the full receipt codec. Link it separately so
// comparison pages and startup checks do not load that code.
import {mkdtempSync,copyFileSync,readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const folder=mkdtempSync(join(tmpdir(),'fmp-shop-'))
try {
  for(const name of readdirSync(cwd).filter(n=>n.endsWith('.blood')&&n!=='package.blood'))
    copyFileSync(join(cwd,name),join(folder,name))
  const manifest=readFileSync(join(cwd,'package.blood'),'utf8')
  writeFileSync(join(folder,'package.blood'),manifest.replace('symbols: [','symbols: ["shop_api", '))
  copyFileSync(join(cwd,'../shop-api/bridge.blood'),join(folder,'bridge.blood'))
  execFileSync(process.env.BLOOD||'blood',['build','firstmove.shop_api','--emit','cdylib',
    '--target','wasm32-unknown-unknown','--dev','--opt','3','--lto','off','-o',join(cwd,'../skills/fmp/scripts/shop.wasm')],
    {cwd:folder,stdio:'inherit'})
}finally{rmSync(folder,{recursive:true,force:true})}
