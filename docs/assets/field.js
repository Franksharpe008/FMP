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
  async function start() {
    const http = await fetch('assets/schedule.wasm?v=29')
    if (!http.ok) throw new Error('Planner unavailable')
    const {instance:{exports:engine}} = await WebAssembly.instantiate(await http.arrayBuffer())
    engine.__wasm_call_ctors?.()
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
