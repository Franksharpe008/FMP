// First Motion Protocol · Frank Sharpe · MIT
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {randomUUID} from 'node:crypto'
import {digest,stableJSON} from './engine.mjs'
import {privateBytes,privateDir,need} from './dev-workspace.mjs'
import {memoryPolicy} from './memory-port.mjs'
export const hash=x=>digest(stableJSON(x))
export const intact=({checksum,...body})=>checksum===hash(body)
export const label=/^[a-z0-9][a-z0-9_.-]{0,79}$/i
export function store(person,write=false){
  need(typeof person==='string'&&label.test(person),'Use a trusted local person alias')
  const home=process.env.FMP_HOME||path.join(os.homedir(),'.fmp')
  need(path.isAbsolute(home),'Use an absolute FMP home')
  const top=path.join(home,'continuity-v1'),dir=path.join(top,digest(person))
  if(!write&&!fs.existsSync(top))return null
  if(!privateDir(home,write)||!privateDir(top,write)||!privateDir(dir,write))return null
  return dir
}
export function memoryDirectory(){
  const dir=path.join(store(process.env.FMP_PERSON||'local',true),'methods')
  privateDir(dir,true)
  return dir
}
export function readPrivate(file){
 const raw=privateBytes(file)
 if(raw===null)return null
 try{return JSON.parse(raw.toString('utf8'))}catch{throw Error('Unreadable record. Preserve it for review.')}
}
// Re-read after acquiring the lock. Only the owner of this lock may
// construct a replacement, and the old record survives every failed check.
export function update(file,kind,current,create){
 const lock=file+'.lock',tmp=path.join(lock,'new')
 const check=state=>memoryPolicy(406,{kind,state})
 try{fs.mkdirSync(lock,{mode:0o700})}catch(e){
  const {skip}=check(e.code==='EEXIST'?'busy':'failed')
  if(skip)return skip
  throw e
 }
 try{
  const plan=check(current()?'current':'stale')
  if(!plan.replace)return plan.skip
  const row=create(randomUUID())
  if(plan.checksum)row.checksum=hash(row)
  const fd=fs.openSync(tmp,'wx',0o600)
  try{
   fs.writeFileSync(fd,JSON.stringify(row))
   if(plan.sync)fs.fsyncSync(fd)
  }finally{fs.closeSync(fd)}
  fs.renameSync(tmp,file)
  return row
 }finally{fs.rmSync(tmp,{force:true});fs.rmdirSync(lock)}
}

export function openRecord(kind,key){
 const dir=memoryDirectory(),file=path.join(dir,kind+'-'+key+'.json')
 const prior=readPrivate(file)
 function current(){
  const now=readPrivate(file)
  return kind==='live'?(now?.checksum??null)===(prior?.checksum??null):now?.revision===prior?.revision
 }
 return {dir,prior,save:create=>update(file,kind,current,create)}
}
