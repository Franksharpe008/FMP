// First Motion Protocol · Frank Sharpe · MIT
// Canvas binding for the projected faces and paths in tools/motion/chip.blood.
(()=>{
'use strict'
const el=document.getElementById('instrument'),ctx=el.getContext('2d')
if(!ctx||!window.fmpMotion)return
const stage=el.parentElement,buttons=[...document.querySelectorAll('.selector button')]
const motion=document.getElementById('motion'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
const tau=2*Math.PI
let frame,last=0,visible=false,playing=!reduced.matches,step=0,aimX=0,aimY=0,turn=0,drag
const {core,buffer}=window.fmpMotion,channel=buffer(14),commands=buffer(core.chip_frame_size())
channel.view().set([0,playing?30:119,.59,.51])
const stop=()=>{cancelAnimationFrame(frame);frame=0;last=0}
const logo=new Path2D('M15 1H48L44 10H11ZM10 14H35L31 23H6ZM5 27H16L11 39H0Z')
const labels=[['BLOOD','#fbfbfc'],['F M P   /   0 1','#d2d9df'],['FMP','#fff'],['FIRST MOTION PROTOCOL','#fff8ec'],['0 8    /    5 1','#fff6f0']]
const colors=new Map(),gradients=[]
function paint(n){
 if(n<0)return gradients[-n]
 if(!colors.has(n))colors.set(n,'#'+n.toString(16).padStart(8,'0'))
 return colors.get(n)
}
function draw(a,n){
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,el.width,el.height)
 ctx.setTransform(a[0],0,0,a[0],a[1],a[2])
 let i=3
 while(i<n){
  const op=a[i++]
  if(op===1){
   ctx.save()
   ctx.transform(a[i++],a[i++],a[i++],a[i++],a[i++],a[i++])
  }else if(op===2)ctx.restore()
  else if(op===3){ctx.save();ctx.rotate(a[i++])}
  else if(op===4||op===5){
   ctx.beginPath()
   if(op===4)ctx.roundRect(a[i++],a[i++],a[i++],a[i++],a[i++])
   else ctx.arc(a[i++],a[i++],a[i++],0,tau)
   const fill=a[i++],stroke=a[i++],width=a[i++]
   if(fill){ctx.fillStyle=paint(fill);ctx.fill()}
   if(stroke){ctx.strokeStyle=paint(stroke);ctx.lineWidth=width;ctx.stroke()}
  }else if(op===6){
   const x=a[i++],y=a[i++],bend=a[i++],elbow=a[i++],row=a[i++],end=a[i++]
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(bend,y);ctx.lineTo(elbow,row);ctx.lineTo(end,row)
   ctx.strokeStyle=paint(a[i++]);ctx.lineWidth=1.4;ctx.stroke()
  }else if(op===7){
   const slot=a[i++],g=ctx.createLinearGradient(a[i++],a[i++],a[i++],a[i++]),count=a[i++]
   for(let j=0;j<count;j++)g.addColorStop(j/(count-1),paint(a[i++]))
   gradients[slot]=g
  }else if(op===8){
   const [text,color]=labels[a[i++]],x=a[i++],y=a[i++],size=a[i++],weight=a[i++]
   ctx.fillStyle=color;ctx.font=weight+' '+size+'px Arial';ctx.fillText(text,x,y)
  }else if(op===9){
   const x=a[i++],y=a[i++],s=a[i++],dy=a[i++]
   ctx.save();ctx.translate(x,y);ctx.scale(s,s)
   ctx.fillStyle='#99210e55';ctx.fill(logo);ctx.translate(0,dy)
   const g=ctx.createLinearGradient(0,0,44,35)
   g.addColorStop(0,'#ffffff');g.addColorStop(.5,'#fffcf5');g.addColorStop(1,'#e8ebee')
   ctx.fillStyle=g;ctx.fill(logo);ctx.restore()
  }else throw Error('Unknown chip drawing command')
 }
}
let charge=0,activity='idle',inChat=false
addEventListener('fmp-visibility',()=>{
 inChat=document.getElementById('guide').open
 if(inChat)stop();else refresh()
})
addEventListener('fmp-power',e=>{
 const {state,percent}=e.detail
 activity=state;charge=percent/100
 refresh()
})
const sweep=stage.parentElement.querySelector('.sweep')
let offset=0
function tick(now){
 frame=0
 const signal=activity==='idle'||activity==='error'?0:activity==='thinking'||activity==='starting'?2:1
 const n=core.chip_frame(channel.p,channel.size,commands.p,commands.size,el.width,el.height,now-last,+playing,step,turn,aimX,aimY,signal,charge)
 if(n<=0)return
 if(sweep){
   offset=core.dial_offset(offset,step,channel.view()[0],now-last,+playing)
   sweep.setAttribute('stroke-dashoffset',String(offset))
 }
 last=now
 draw(commands.view(),n)
 if(core.scan){
   const scan=core.scan(channel.view()[0],playing?1:0)
   stage.style.setProperty('--glint',String(Math.round(1000*scan)/10)+'%')
   document.getElementById('race-strip')?.style.setProperty('--glint',String(Math.round(1000*scan)/10)+'%')
 }
 if(playing&&visible)frame=requestAnimationFrame(tick)
}
function refresh(){
 if(!inChat&&visible&&!frame)frame=requestAnimationFrame(tick)
}
function size(){
 const r=el.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1)
 el.width=Math.round(r.width*d);el.height=Math.round(r.height*d)
 refresh()
}
function toggle(value){
 playing=value
 window.dispatchEvent(new CustomEvent('fmp-motion',{detail:playing}))
 motion.setAttribute('aria-label',motion.title=value?'Pause motion':'Play motion')
 motion.querySelector('path').setAttribute('d',value?'M8 5v14M16 5v14':'M6 4l13 8-13 8Z')
 if(!value){stop();aimX=aimY=0}
 refresh()
}
buttons.forEach((button,i)=>button.addEventListener('click',()=>{step=i;turn=0;aimX=aimY=0;refresh()}))
el.onpointerdown=e=>{if(e.button===0){drag=[e.clientX,turn+aimX];el.setPointerCapture(e.pointerId)}}
el.onpointermove=e=>{
 if(drag){turn=drag[1]+(e.clientX-drag[0])*.011;aimX=0;refresh()}
 else if(e.pointerType==='mouse'&&playing){
  const r=el.getBoundingClientRect()
  aimX=((e.clientX-r.left)/r.width-.5)*.35;aimY=((e.clientY-r.top)/r.height-.5)*.14
 }
}
el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{drag=null}
el.onpointerleave=()=>{aimX=aimY=0}
motion.onclick=()=>toggle(!playing)
reduced.addEventListener('change',()=>toggle(!reduced.matches))
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)refresh();else stop()}).observe(stage)
new ResizeObserver(size).observe(stage)
el.hidden=motion.hidden=false;size();toggle(playing)
tick(performance.now());stage.classList.add('live')
})()
