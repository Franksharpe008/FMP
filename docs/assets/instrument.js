// First Motion Protocol · Frank Sharpe · MIT
// Orthographic exploded view. Draw each machined face on its own moving plane.
(()=>{
'use strict'
const el=document.getElementById('instrument'),ctx=el.getContext('2d')
if(!ctx)return
const stage=el.parentElement,buttons=[...document.querySelectorAll('.selector button')]
const motion=document.getElementById('motion'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
const pi=Math.PI,tau=2*pi
let frame,t=0,last=0,visible=false,playing=!reduced.matches,step=0,gap=playing?30:119,aimX=0,aimY=0,turn=0,drag,angle=.59,tilt=.51
const stop=()=>{cancelAnimationFrame(frame);frame=0;last=0}
const logo=new Path2D('M15 1H48L44 10H11ZM10 14H35L31 23H6ZM5 27H16L11 39H0Z')
function shade(x,y,x2,y2,...stops){
 const g=ctx.createLinearGradient(x,y,x2,y2)
 stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
 return g
}
function box(x,y,w,h,r,fill,stroke,lw=1){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r)
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}
}
function disc(x,y,r,fill,stroke,lw=1){
 ctx.beginPath();ctx.arc(x,y,r,0,tau)
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}
}
function label(text,x,y,size,color,weight=600,font='Arial'){
 ctx.fillStyle=color;ctx.font=weight+' '+size+'px '+font;ctx.fillText(text,x,y)
}
const wide=392,deep=351
let ca,sa,sl,cl
function face(height,draw){
 ctx.save()
 ctx.transform(ca,sa*sl,-sa,ca*sl,0,-height*cl)
 draw()
 ctx.restore()
}
function shell(z,h,r,palette,top,line){
 // Draw the side walls in world coordinates, and put the machined lip on top.
 const edge=shade(-260,0,260,0,...palette)
 for(let i=h;i>0;i-=1.3)face(z-i,()=>box(-wide/2,-deep/2,wide,deep,r,edge))
 face(z-h+.6,()=>box(-196,-175.5,392,351,r,null,'#090b1033',1.6))
 face(z-2,()=>box(-196,-175.5,392,351,r,null,'#fff5',1.2))
 face(z,()=>box(-196,-175.5,392,351,r,top,line,1.6))
}
function contacts(z,metal,hot=false){
 // Metallic contacts are fixed to one outer edge, including during a full rotation.
 if(ca>0){
  ctx.save();ctx.transform(ca,sl*sa,0,1,-sa*175.5,-z*cl+sl*ca*175.5)
  box(-153,3,194,13,2,'#14171a')
  for(let i=0;i<21;i++)box(-150+i*9,4,5.3,10,1,metal)
  for(let i=0;i<6;i++)box(92+i*10,4,4,9,1,'#0e1417')
  box(59,5,21,6,2,hot?'#ff5424':'#68737c')
  ctx.restore()
 }
 if(sa>0){
  ctx.save();ctx.transform(-sa,sl*ca,0,1,ca*196,-z*cl+sl*sa*196)
  for(let i=0;i<18;i++)box(-116+i*8,4,4.5,10,1,'#0f1215')
  box(71,5,48,7,2,'#101416')
  box(76,6,38,4.5,1,hot?'#f86e37':'#8e969d')
  ctx.restore()
 }
}
function bolts(red=false){
 for(const x of [-167,167])for(const y of [-147,147]){
  disc(x,y,6,red?'#992811':'#29323a','#ffffff80',.9)
  disc(x+.3,y+.7,4,red?'#e14219':'#87909a')
  box(x-2.3,y-.5,4.6,1,0,'#24211e9e')
 }
}
function circuit(light){
 for(let q=0;q<4;q++){
   ctx.save();ctx.rotate(q*pi/2)
   for(let j=-5;j<=5;j++){
     const k=Math.abs(j),a=j*10,b=j*18,x0=73,x1=91+4*k,x2=x1+Math.abs(b-a),x3=147-(k%3)*6
     ctx.beginPath();ctx.moveTo(x0,a);ctx.lineTo(x1,a);ctx.lineTo(Math.min(x2,x3-3),b);ctx.lineTo(x3,b)
     ctx.strokeStyle=light?'#444e5855':'#a4adb54d';ctx.lineWidth=1.4;ctx.stroke()
     disc(x3,b,2,light?'#a2afb9':'#bd975e')
     if((j+q)%3===0){
       const p=(t*.48+q*.25+k*.19)%1,x=x0+p*(x3-x0)
       const y=a+(b-a)*Math.max(0,Math.min(1,(x-x1)/Math.max(1,Math.min(x2,x3-3)-x1)))
       disc(x,y,2.3,light?'#f64b15':'#ff9559')
     }
   }
   ctx.restore()
 }
}
function base(z){
 shell(z,24,33,['#151b22','#353e48','#0c1014','#28313a','#101317','#343c47','#0b0e12'],
  shade(-165,-180,170,190,'#363f48','#161b21','#29333f','#12171d'),'#505d67')
 contacts(z,shade(0,-245,0,245,'#c19458','#ffd088','#be955d'),true)
 face(z,()=>{
   box(-188,-167,376,334,27,null,'#646d79',1)
   box(-183,-162,366,324,24,null,'#07090d',2)
   circuit(false);bolts()
   for(let j=0;j<18;j++)box(-92+10*j,141,6,15,1,'#c69d58')
   box(-84,-78,168,156,16,'#080e12','#83909c',1.5)
   box(-74,-68,148,136,12,'#333d48','#69707b',1.7)
 })
}
function board(z){
 shell(z,10,30,['#84929d','#cdd5d8','#556470','#9eabb6','#6b7985','#bcc4cc','#626b79'],
  shade(-190,140,225,-175,'#cad2d8f7','#97a7b6ee','#d9e2e8ed','#97a5b1ef'),'#f4fafc')
 face(z,()=>{
   box(-189,-168,378,336,26,null,'#ffffffb0',2)
   box(-183,-162,366,324,23,null,'#62738177',1)
   circuit(true);bolts()
   for(let i=0;i<13;i++){
     box(-125+i*7,113,3.5,30,1.7,'#5f6f7e','#eff4f6',.6)
     box(39+i*7,-141,3.5,30,1.7,'#576475','#e6eef5',.6)
   }
   for(let k=0;k<7;k++)for(let j=0;j<3;j++)disc(87+k*9,115+j*9,2.3,'#52606c')
   box(-74,-70,148,140,18,'#4f5b65','#ffffff',2)
   for(const s of [-1,1])for(let k=0;k<11;k++)box(-49+k*9,s*71,5,6,1,'#deac67')
   box(-69,-66,138,132,16,'#14191f','#202732')
   box(-59,-55,118,110,9,shade(-62,30,67,-29,'#2b3840','#13171d','#38434d'),'#71808d',1)
   label('BLOOD',-41,33,21,'#fbfbfc',700)
   label('F M P   /   0 1',-29,46,8,'#d2d9df',500)
   const sweep=141*Math.sin(t*1.3)
   box(-156,sweep-1,312,2,1,shade(-156,0,156,0,'#ff551500','#ff4b0a','#fff3d8','#ff4b0a','#ff551500'))
   const mask=shade(-100,-100,145,125,'#1d293568','#1d212655','#0c131802')
   box(-178,-153,354,303,20,mask)
 })
 if(ca>0){
  ctx.save();ctx.transform(ca,sl*sa,0,1,-sa*175.5,-z*cl+sl*ca*175.5)
  box(25,1,79,7,2,'#4a5159')
  box(28,2,72,4.6,1,'#fb5627')
  box(30+50*((t*.6)%1),2,17,4,1,'#ffd2a3')
  ctx.restore()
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
function lid(z){
 shell(z,18,32,['#8f240a','#f64a16','#c3330c','#a52107','#ec3e12','#c4310e','#982204'],
  shade(-224,118,180,-166,'#ff7741','#ff5925','#ff470e','#ec390c','#ff5d2c'),'#ff916c')
 face(z,()=>{
   box(-191,-170,382,340,28,null,'#ffd0b570',2.4)
   box(-187,-166,374,332,26,null,'#c2310d70',1.5)
   bolts(true)
   ctx.save();ctx.translate(-82,-75);ctx.scale(3.52,3.52)
   ctx.fillStyle='#99210e55';ctx.fill(logo);ctx.translate(0,-.65)
   ctx.fillStyle=shade(0,0,44,35,'#ffffff','#fffcf5','#e8ebee');ctx.fill(logo);ctx.restore()
   label('FMP',-145,146,20,'#fff',700)
   label('FIRST MOTION PROTOCOL',-89,145,7.2,'#fff8ec',600)
   for(let i=0;i<27;i++)box(80+i*2.6,-149, i%3===0?2:1,18,0,'#fff8f0ca')
   label('0 8    /    5 1',80,-122,7,'#fff6f0')
   for(let i=0;i<3;i++)disc(123+12*i,139,3.4,step===i?'white':'#aa300d')
   if(activity!=='idle'&&activity!=='error'){
     box(-86,94,170,6,3,'#9c260d89')
     if(charge>0)box(-86,94,Math.max(5,170*charge),6,3,'#fff8e6')
     if(playing&&(activity==='thinking'||activity==='starting'))box(-83+(t*113)%133,94,31,6,3,'#ffce80')
   }
   const x=Math.sin(t*.66)*380
   box(-194,-173,388,346,31,shade(x-138,-80,x+127,70,'#fff0','#fff0','#ffffff23','#fff0','#fff0'))
 })
 if(ca>0){
   ctx.save();ctx.transform(ca,sl*sa,0,1,-sa*175.5,-z*cl+sl*ca*175.5)
   for(let i=0;i<4;i++)box(-145+9*i,4,4,8,1.6,'#501c15')
   box(113,4,40,7,2,'#ad290b')
   box(116,5,34,4,2,'#ffb188')
   ctx.restore()
 }
}
function draw(){
 const w=el.width,h=el.height,k=Math.min(w/637,h/560)
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h)
 ctx.setTransform(k,0,0,k,w/2,h*.48)
 ca=Math.cos(angle);sa=Math.sin(angle);sl=Math.sin(tilt);cl=Math.cos(tilt)
 const lift=playing?Math.sin(t*1.22)*5:0
 base(-gap);board(1+lift*.4);lid(gap+lift)
}
function tick(now){
 frame=0
 const dt=Math.min((now-last||16)*.001,.05);last=now
 if(playing)t+=dt
 const wanted=[124,78,23][step], pitch=[.505,.61,.704][step]+aimY
 const az=.58+turn+aimX+[0,.29,-.14][step]+(playing?Math.sin(.72*t)*.077:0)
 const ease=playing?1-Math.exp(-dt*5.1):1
 gap+=(wanted-gap)*ease
 angle+=(az-angle)*ease
 tilt+=(pitch-tilt)*ease
 draw()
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
