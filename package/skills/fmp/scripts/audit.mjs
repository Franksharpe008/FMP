// Frank Sharpe · MIT. Local read-only review, no network or executable input.
function need(ok,msg){if(!ok)throw Error(msg)}
const text=x=>typeof x==='string'&&x.trim().length&&x.length<=512
const hex=x=>typeof x==='string'&&/^[a-f0-9]{7,64}$/i.test(x)
const count=xs=>{
 const m=new Map()
 for(const x of xs)m.set(x,1+(m.get(x)??0))
 return Object.fromEntries(m)
}
function verifyNotice(m,runs){
 if(![m.repo,m.workflow,m.ref].every(text)||!hex(m.commit))return 'unverified alert'
 const history=runs.filter(r=>r.repo.toLowerCase()===m.repo.toLowerCase()&&r.workflow===m.workflow&&r.ref===m.ref)
 const candidates=history.filter(r=>r.commit.toLowerCase().startsWith(m.commit.toLowerCase()))
 if(new Set(candidates.map(r=>r.commit)).size!==1||!candidates.some(r=>r.status==='failure'))return 'unverified alert'
 const latest=Math.max(...history.map(r=>r.order))
 const records=history.filter(r=>r.order===latest)
 if(records.length!==1)return 'ambiguous run history'
 const last=records[0]
 if(last.status==='success'&&last.order>Math.max(...candidates.filter(r=>r.status==='failure').map(r=>r.order)))return 'later success on same ref'
 return last.status==='failure'?'latest failure on same ref':'no final result'
}
export function audit({messages=[],runs=[],repositories=[],checkouts=[]}){
 for(const list of [messages,runs,repositories,checkouts])need(Array.isArray(list)&&list.length<=5000,'Invalid row count')
 for(const r of runs)need([r.repo,r.workflow,r.ref,r.status].every(text)&&hex(r.commit)&&Number.isSafeInteger(r.order),'Missing run identity')
 const names=new Set(repositories.map(r=>r.name?.toLowerCase()))
 need(names.size===repositories.length&&repositories.every(r=>text(r.name)),'Expected distinct repositories')
 for(const c of checkouts)need(text(c.name)&&names.has(c.name.toLowerCase())&&typeof c.partial==='boolean','Unknown checkout or coverage')
 const mail=messages.map((m,index)=>{
   const subject=(m.subject??'').toLowerCase(),summary=(m.summary??'').toLowerCase()
   let category='other'
   if(m.repo||/run failed/.test(subject))category=verifyNotice(m,runs)
   else if(/delivery status.*failure|undeliverable|mail delivery failed/.test(subject))category='delivery failure'
   else if(/\bcorrection\b|\bcorrected\b/.test(subject))category='check earlier statement'
   else if(/\binterview\b/.test(subject)&&/\b(invitation|reminder|confirmation|schedule|scheduling|notification)\b/.test(subject))category='review scheduling'
   else if(/marketplace/.test(summary)&&/skill/.test(summary))category='marketplace outreach'
   else if(/applying/.test(summary)&&/role/.test(summary))category='application response'
   return {index,category}
 })
 const inventory=repositories.map((r,index)=>{
   const found=checkouts.filter(c=>c.name.toLowerCase()===r.name.toLowerCase())
   return {index,checkouts:found.length,partial:found.filter(c=>c.partial).length,
    tests:found.some(c=>c.tests===true)||r.testScript===true?'test signal found':'unconfirmed',
    coverage:found.length?'local file hints':r.manifest||r.readme?'remote document signals':'metadata only'}
 })
 return {mail,counts:count(mail.map(r=>r.category)),inventory,coverage:count(inventory.map(r=>r.coverage)),limit:'Input snapshot only. Confirm identity, context and the newest run before action. File hints do not prove test coverage.'}
}
