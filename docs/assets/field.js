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
  const loaded=fetch('assets/schedule.wasm?v=31').then(async http=>{
    if(!http.ok)throw new Error('FMP offline')
    const {instance:{exports:engine}}=await WebAssembly.instantiate(await http.arrayBuffer())
    engine.__wasm_call_ctors?.()
    return engine
  }).catch(()=>null)
  window.fmpIntake=async question=>{
    const engine=await loaded
    if(!engine?.chat_guide)return null
    const bytes=new TextEncoder().encode(question)
    if(!bytes.length||bytes.length>4096)return null
    const size=Math.max(16,bytes.length),capacity=16384
    const src=engine.blood_alloc(size,16)>>>0
    if(!src)return null
    try{
      const dst=engine.blood_alloc(capacity,16)>>>0
      if(!dst)return null
      try{
        new Uint8Array(engine.memory.buffer,src,bytes.length).set(bytes)
        const n=engine.chat_guide(src,bytes.length,dst,capacity)
        return n<0||n>capacity?null:new TextDecoder().decode(new Uint8Array(engine.memory.buffer,dst,n))
      }finally{engine.blood_free(dst,capacity)}
    }finally{engine.blood_free(src,size)}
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
      const mode = Number(form.elements.linkage.value)
      let saved
      try { saved = engine.schedule(a,b,c,mode) } catch { return unavailable() }
      if (saved < 0 || saved > Math.min(a,b)) return unavailable()
      const total = a + b
      const split = saved > 0
      read('team-choice').textContent = split ? 'Split the work' : 'Work in order'
      read('team-gain').textContent = saved + ' min saved'
      read('team-why').textContent = split
        ? (total - saved) + ' min with two agents, including handoff. One agent takes ' + total + ' min.'
        : (mode === 1 ? 'B needs A’s result first.' : mode === 2 ? 'Both jobs write to the same file.' :
          'The handoff costs as much time as the overlap saves, or more.') + ' Allow ' + total + ' min.'
      mark('time-a',0,a,total)
      mark('time-b',split ? 0 : a,split ? b : total,total)
      mark('time-c',split ? Math.max(a,b) : total,total-saved,total)
      read('time-end').textContent = total + ' min'
    }
    form.addEventListener('input',refresh)
    form.addEventListener('reset',() => setTimeout(refresh,0))
    form.hidden = false
    notice.hidden = true
    refresh()
  }
  start().catch(unavailable)
})()
