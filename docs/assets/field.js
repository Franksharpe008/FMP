// Page controls and drawing only. The same plan_group used by FMP chooses the schedule.
(() => {
  // Let the fixed chat shortcut yield to controls or scores on narrow screens.
  if ('IntersectionObserver' in window) {
    const visible = new Set()
    const observer = new IntersectionObserver(entries => {
      for (const item of entries) {
        if (item.isIntersecting) visible.add(item.target)
        else visible.delete(item.target)
      }
      document.documentElement.classList.toggle('reading-field', visible.size > 0)
    })
    for (const item of document.querySelectorAll('#job-times, #workflow .scores')) observer.observe(item)
  }
  const form = document.getElementById('job-times')
  const read = id => document.getElementById(id)
  const notice = read('plan-notice')
  const [workA, workB, trade] = form.querySelectorAll('input[type=range]')
  const mark = (id, start, end, total) => {
    const bar = read(id)
    bar.style.left = (100 * start / total) + '%'
    bar.style.width = (100 * (end - start) / total) + '%'
  }
  function unavailable() {
    form.hidden = true
    notice.hidden = false
  }
  // Run dev.29's Blood intake before model prompts, using its local WASM buffers.
  const loaded=fetch('assets/schedule.wasm?v=32').then(async http=>{
    if(!http.ok)throw new Error('FMP offline')
    const {instance:{exports:engine}}=await WebAssembly.instantiate(await http.arrayBuffer())
    engine.__wasm_call_ctors?.()
    return engine
  }).catch(()=>null)
  window.fmpIntake=question=>queryBlood('chat_guide',question,4096)
  async function queryBlood(method,question,limit){
    const engine=await loaded
    if(!engine?.[method])return null
    const bytes=new TextEncoder().encode(question)
    if(!bytes.length||bytes.length>limit)return null
    const size=Math.max(16,bytes.length),capacity=16384
    const src=engine.blood_alloc(size,16)>>>0
    if(!src)return null
    try{
      const dst=engine.blood_alloc(capacity,16)>>>0
      if(!dst)return null
      try{
        new Uint8Array(engine.memory.buffer,src,bytes.length).set(bytes)
        const n=engine[method](src,bytes.length,dst,capacity)
        return n<0||n>capacity?null:new TextDecoder().decode(new Uint8Array(engine.memory.buffer,dst,n))
      }finally{engine.blood_free(dst,capacity)}
    }finally{engine.blood_free(src,size)}
  }
// Reuse the same bounded UTF-8 bridge for literal, local list cleanup.
  const cleanForm=read('list-now'),source=read('list-source'),output=read('list-out'),copy=read('copy-list'),count=read('list-count')
  loaded.then(engine=>{
    if(!engine?.clean_lines)return
    cleanForm.closest('.quick-list').hidden=false
    document.querySelector('.learn-more').open=false
  })
  let turn=0
  source.oninput=()=>{
    turn++
    output.value=''
    count.textContent=''
    copy.textContent='Copy clean list'
    copy.hidden=true
  }
  cleanForm.onsubmit=async e=>{
    e.preventDefault()
    source.oninput()
    const id=turn
    const lines=source.value
    if(!lines.trim()){count.textContent='Add at least one name or ID.';source.focus();return}
    const answer=await queryBlood('clean_lines',lines,16384).catch(()=>null)
    if(id!==turn)return
    if(!answer){count.textContent='Couldn’t clean this list. Try a smaller group of lines.';return}
    output.value=answer
    count.textContent=lines.split('\n').length+' lines in · '+answer.split('\n').length+' kept'
    copy.hidden=false
  }
  copy.onclick=async()=>{
    const id=turn
    try{await navigator.clipboard.writeText(output.value);if(turn===id)copy.textContent='Copied'}
    catch{output.select();count.textContent='Use Copy to save the selected lines.'}
  }
  async function start() {
    const engine = await loaded
    if(!engine)return unavailable()
    const refresh = () => {
      const [a,b,c] = [workA, workB, trade].map(input => {
        input.nextElementSibling.textContent = input.value + ' min'
        input.setAttribute('aria-valuetext',input.value + (input.value==='1'?' minute':' minutes'))
        return input.valueAsNumber
      })
const mode=Number(form.elements.linkage.value)
      let result
      try{result=engine.decision(a,b,c,mode)}catch{return unavailable()}
      if(result===-1||result< -3||result>Math.min(a,b))return unavailable()
      const first=read('task-a').value.trim(),second=read('task-b').value.trim()
      const one=first||'Check prices',two=second||'Proofread'
      const together=result>0, total=a+b,saved=Math.max(0,result),finish=total-saved
      const wait=result===-2,conflict=result===-3,free=!wait&&!conflict
      const minutes=n=>n+' min'
      read('plan-narrative').hidden=false
      read('label-a').textContent=one
      read('label-b').textContent=two
      read('team-situation').textContent=first||second?'Your two tasks are “'+one+'” and “'+two+'”. Change how they depend on each other to see when each can start.':
        wait?'An offer goes out today. The proofreader needs the final prices before checking the copy.':
        conflict?'An offer goes out today. Both agents need to edit the same file. If they save over each other, you could lose a change.':
        'An offer goes out today. One agent checks prices. Another proofreads a separate draft. Can they start together?'
      const reason=together?'Start both now':wait?'Wait for the first result':conflict?'Use one editor at a time':'Keep it with one agent'
      const why=together?'The longer task takes '+minutes(Math.max(a,b))+'. '+(c?'Add '+minutes(c)+' to combine both results. ':'There’s no extra time to combine the results. ')+'Finish in '+minutes(finish)+' instead of '+minutes(total)+'.':
        wait?'“'+two+'” needs the result of “'+one+'”. It can start after '+minutes(a)+'. Allow '+minutes(total)+' for both.':
        conflict?'Both tasks change the same file. Finish “'+one+'” before starting “'+two+'” to protect both edits. Allow '+minutes(total)+'.':
        'You could overlap '+minutes(Math.min(a,b))+' of work, but combining the results takes '+minutes(c)+'. One agent can finish both in '+minutes(total)+'.'
      read('team-choice').textContent=reason
      read('team-why').textContent=why
      read('team-gain').textContent=minutes(saved)+' saved'
      read('team-speech').textContent=reason+'. '+why
      trade.disabled=!free
      read('handoff-note').textContent=free?'Include time to collect and check both agents’ work.':'No handoff required. FMP keeps both tasks with one agent.'
      read('handoff').nextElementSibling.textContent=free?minutes(c):'—'
      form.style.setProperty('--share',100*a/total+'%')
      form.classList.toggle('parallel',together)
      mark('time-a',0,a,total)
      mark('time-b',together?0:a,together?b:total,total)
      mark('time-c',together?Math.max(a,b):total,finish,total)
      read('time-end').textContent=minutes(total)
      read('time-plan').textContent=minutes(finish)
    }
    form.addEventListener('input',refresh)
    form.addEventListener('reset',() => setTimeout(refresh,0))
    form.hidden = false
    notice.hidden = true
    refresh()
  }
  start().catch(unavailable)
})()
