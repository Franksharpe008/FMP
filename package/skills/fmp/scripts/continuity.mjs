// First Move Protocol · Frank Sharpe · MIT
// One private local store. The host supplies identity and workspace, never prompt text.
import fs from 'node:fs'
import path from 'node:path'
import {readPrivate,update,store,label} from './history.mjs'
export {readPrivate,memoryDirectory} from './history.mjs'
import {memoryPolicy,dict,need} from './memory-port.mjs'
import {digest} from './engine.mjs'
const revision=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v)
function fields(x,kind,scope){
  const keys=dict(x)?Object.keys(x):null
  const options=['preserve','style','state','mode'].map(k=>typeof x?.[k]==='string'?x[k].trim().match(/^[a-z]{1,16}$/)?.[0]||'':'')
  return memoryPolicy(505,{kind,keys,options,...scope})
}
function plain(value,max=360){
  need(typeof value==='string'&&value.trim()&&value.length<=max&&!/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(value),'Supply short single-line text')
  need(!/(?:bearer\s+|(?:password|cookie|api[-_ ]?key|secret|token|pin|invitation code)\s*[:=]|[a-z]+:\/\/|-----BEGIN |\b(?:gh[pousr]_|sk-)[\w-]{8,}|\b[A-Za-z0-9_-]{48,}\b)/i.test(value),'Omit links, credentials and private identifiers')
  return value.trim()
}
function checked(data,kind){
  const {order,issue}=fields(data,kind),clean={}
  for(const key of order)clean[key]=plain(data[key],key==='name'?80:360)
  need(!issue,issue)
  return clean
}
function scope(cwd,write=false){
  const person=process.env.FMP_PERSON||'local'
  const project=process.env.FMP_PROJECT||'work-'+digest(fs.realpathSync(cwd)).slice(0,32)
  need(label.test(project)&&label.test(person),'Invalid project or person alias')
  return {project,dir:store(person,write)}
}
const address=(dir,id)=>path.join(dir,id==='person'?'person.json':digest('project:'+id)+'.json')
const projectId=s=>'project-'+s.project
function record(dir,id){
  if(!dir)return null
  const row=readPrivate(address(dir,id))
  if(!row)return null
  fields(row,'record',{bound:row.schema===1&&row.id===id,version:revision(row.revision)})
  need(typeof row.savedAt==='string'&&new Date(row.savedAt).toISOString()===row.savedAt,'Invalid checkpoint. Review the local record.')
  if(row.data===null)return {revision:row.revision,data:null}
  return {revision:row.revision,savedAt:row.savedAt,host:plain(row.host,64),model:plain(row.model,120),data:checked(row.data,id==='person'?'person':'work')}
}
export function resume(cwd=process.cwd()){
  const s=scope(cwd),{dir}=s
  return {project:s.project,person:record(dir,'person'),work:record(dir,projectId(s))}
}
const handoff=(work,person)=>memoryPolicy(72,{state:work?.data?.state,
  age:work?.data?Date.now()-Date.parse(work.savedAt):0,person:!!person?.data})
// Give a resuming agent just the pending action. Omit past actions and personal data.
export function pending(cwd=process.cwd()){
  const {work}=resume(cwd)
  if(!work?.data)return null
  const {state,next,constraints,question}=work.data
  const {needsReview,pending,ask}=handoff(work)
  return {revision:work.revision,savedAt:work.savedAt,state,needsReview,
    pending:pending?{next,constraints}:null,
    question:ask?question:undefined}
}
export function recent(cwd=process.cwd()){
  const s=scope(cwd),{dir}=s
  if(!dir)return []
  const rows=[]
  for(const f of fs.readdirSync(dir)){
    if(!/^[a-f0-9]{64}\.json$/.test(f))continue
    const id=readPrivate(path.join(dir,f))?.id
    need(typeof id==='string'&&id.startsWith('project-')&&label.test(id.slice(8))&&address(dir,id)===path.join(dir,f),'Invalid project entry')
    const r=record(dir,id)
    if(r?.data)rows.push({project:id.slice(8),savedAt:r.savedAt,state:r.data.state,goal:r.data.goal})
  }
  return rows.sort((a,b)=>b.savedAt.localeCompare(a.savedAt)).slice(0,20)
}
export function saveCheckpoint(cwd,kind,entry,erase=false){
  fields(entry,erase?'erase':'save',{target:kind==='work'||kind==='person',version:entry?.previous===null||revision(entry?.previous)})
  const data=erase?null:checked(entry.data,kind)
  const s=scope(cwd,true),{dir}=s
  const id=kind==='person'?'person':projectId(s),file=address(dir,id)
  const host=plain(process.env.FMP_HOST||'unspecified',64)
  const model=plain(process.env.FMP_MODEL||process.env.FMP_PROFILE||'unspecified',120)
  const {savedAt,revision:next}=update(file,'checkpoint',()=>(record(dir,id)?.revision??null)===entry.previous,
    revision=>({schema:1,id,revision,savedAt:new Date().toISOString(),host:erase?'removed':host,model:erase?'removed':model,data}))
  return {savedAt,revision:next,kind,erased:erase}
}
export function continuityContext(cwd){
  const {person,work}=resume(cwd)
  const {notice,needsReview}=handoff(work,person)
  return notice&&notice+JSON.stringify({
    preferences:person?.data||null,preferenceDate:person?.data?person.savedAt:null,
    checkpoint:work?.data?work:null,checkFreshness:needsReview
  })
}
