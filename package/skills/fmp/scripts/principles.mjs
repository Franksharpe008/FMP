// Source links are provenance only. No fetched content is loaded or executed.
import {readFileSync} from 'node:fs'
import {digest} from './engine.mjs'
let entries,byRole
function catalog(){
  entries??=JSON.parse(readFileSync(new URL('../references/principles.json',import.meta.url),'utf8'))
  return entries
}
export function principles(){return structuredClone(catalog())}
export function guide(text,domain,variation=0){
  const words=new Set(text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[])
  // Only group the fixed catalog. Never retain prompts, candidate scores or user data.
  byRole??=['brief','method','check'].map(role=>catalog().filter(p=>p.role===role))
  return byRole.map(pool=>{
    const score=p=>{
      let n=p.domains.includes(domain)?3:0
      for(const w of p.signals)if(words.has(w))n+=5
      return n
    }
    if(variation===0){
      // The first pass needs only the highest-scoring band, with the existing tie rule.
      let best=-1
      const leaders=[]
      for(const p of pool){
        const value=score(p)
        if(value>best){best=value;leaders.length=0}
        if(value===best)leaders.push(p)
      }
      let top=leaders[0]
      if(leaders.length>1){
        let stamp=digest(text+' '+top.repo)
        for(let i=1;i<leaders.length;i++){
          const next=digest(text+' '+leaders[i].repo)
          if(next.localeCompare(stamp)<0){top=leaders[i];stamp=next}
        }
      }
      const {role,repo,move,check,source}=top
      return {role,repo,move,check,source}
    }
    const role=pool[0].role
    const candidates=pool.map(p=>({p,score:score(p),tie:null}))
    const meaningful=candidates.filter(c=>c.score>0)
    const list=meaningful.length?meaningful:candidates
    // Only break ties within the requested score band. Never expose the shared catalog.
    list.sort((a,b)=>b.score-a.score)
    const index=variation%list.length
    const tier=list.filter(c=>c.score===list[index].score)
    const skip=list.indexOf(tier[0])
    if(tier.length>1){
      for(const c of tier)c.tie=digest(text+' '+c.p.repo)
      tier.sort((a,b)=>a.tie.localeCompare(b.tie))
    }
    const {p}=tier[index-skip]
    return {role,repo:p.repo,move:p.move,check:p.check,source:p.source}
  })
}
