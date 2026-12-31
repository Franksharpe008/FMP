// First Move Protocol · Frank Sharpe · MIT
import {readdirSync,lstatSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=fileURLToPath(new URL('../',import.meta.url)), entries={}
function add(path) {
  const src=join(root,path), st=lstatSync(src)
  if(st.isDirectory()) return readdirSync(src).sort().forEach(n=>add(path+'/'+n))
  if(!st.isFile()||/\.(node|log|pyc|blood|c|env|key|pem)$/.test(path))throw Error('Unexpected runtime file '+path)
  entries[path]=createHash('sha256').update(readFileSync(src)).digest('hex')
}
for(const name of ['launch.mjs','package/LICENSE','package/NOTICE','package/THIRD-PARTY','package/package.json','package/skills/fmp'])add(name)
writeFileSync(join(root,'runtime.json'),JSON.stringify(entries,null,2)+'\n')
