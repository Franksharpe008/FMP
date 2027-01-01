// First Motion Protocol · Frank Sharpe · MIT
// The host supplies names and enforces I/O limits. Never open file contents.
import fs from 'node:fs'
import path from 'node:path'
import {advise} from './advisor.mjs'

export function inspect(dir,{explicit=false}={}){
  const budget=explicit?250:25,start=performance.now(),queue=[[dir,0]]
  const facts={files:[],dirs:[],visited:0,partial:false}
  let opened=0,stop=false
  while(queue.length&&!stop){
    if(facts.visited>=1200||opened>=64||performance.now()-start>budget){facts.partial=true;break}
    const [base,depth]=queue.shift(),children=[]
    let handle
    try{
      handle=fs.opendirSync(base);opened++
      let file
      while((file=handle.readSync())){
        if(++facts.visited>1200||(facts.visited%32===0&&performance.now()-start>budget)){
          facts.partial=stop=true
          break
        }
        if(file.isSymbolicLink())continue
        if(file.isDirectory())children.push(file.name)
        else if(file.isFile())facts.files.push(file.name.toLowerCase())
      }
    }catch{facts.partial=true}finally{handle?.closeSync()}
    if(!children.length)continue
    const names=children.map(n=>n.toLowerCase())
    const ranks=advise(36,JSON.stringify(names))
    for(const [i,rank] of ranks.entries()){
      if(!rank)continue
      if(depth>=4){facts.partial=true;continue}
      facts.dirs.push(names[i])
      const item=[path.join(base,children[i]),depth+1]
      if(rank===2)queue.unshift(item)
      else queue.push(item)
    }
  }
  return advise(37,JSON.stringify(facts))
}
export function direction(map){return advise(38,JSON.stringify(map))}
