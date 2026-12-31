// One input in flight. A failed future read is observed before that result is used.
import {open} from 'node:fs/promises'
import {comparator} from './creative.mjs'
async function read(file){
  const handle=await open(file,'r')
  try {
    const st=await handle.stat()
    if(!st.isFile()||st.size>2097152)throw Error('Supply a regular file up to 2 MiB')
    return JSON.parse(await handle.readFile('utf8'))
  } finally {await handle.close()}
}
export async function sequence(files){
  if(!files.length||files.length>24)throw Error('Use 1–24 revisions')
  const compare=comparator(),rows=[]
  let ready=read(files[0])
  for(const [i] of files.entries()){
    const data=await ready
    if(i+1<files.length){ready=read(files[i+1]);ready.catch(()=>{})}
    rows.push({revision:i+1,...compare(data),work:compare.stats()})
  }
  return rows
}
