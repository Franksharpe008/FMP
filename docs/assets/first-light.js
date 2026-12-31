// First Motion Protocol · First light. The three paths below use the coordinates of mark.svg.
(()=>{
 const dialog=document.getElementById('first-light'),canvas=dialog.querySelector('canvas')
 const ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)')
 if(!ctx||!dialog.showModal)return
 const shapes=[[[15,1],[48,1],[44,10],[11,10]],[[10,14],[35,14],[31,23],[6,23]],[[5,27],[16,27],[11,39],[0,39]]]
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=x=>1-(1-clamp(x))**4
 let w,h,scale,cx,cy,frame,timer,start
 const stars=Array.from({length:370},(_,i)=>[i*2.39996,(i*137%367)/367,(i*83%211)/211])
 function measure(){
   const d=Math.min(window.devicePixelRatio||1,1.6)
   w=dialog.clientWidth;h=dialog.clientHeight
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
   ctx.setTransform(d,0,0,d,0,0)
   cx=w/2;cy=h*.46;scale=Math.min(w*.0056,h*.0066)
 }
 function path(points,x,y){
   ctx.beginPath()
   for(const p of points)ctx.lineTo(x+(p[0]-24)*scale,y+(p[1]-20)*scale)
   ctx.closePath()
 }
 function draw(now){
   const t=(now-start)/1000
   const charge=ease(t/.97),pulse=ease((t-.91)/1.5),radius=Math.hypot(w,h)*.64
   ctx.fillStyle='#090c0f';ctx.fillRect(0,0,w,h)
   const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,radius)
   glow.addColorStop(0,'rgba(243,69,15,'+(.14+.44*Math.exp(-(((t-.98)*5)**2)))+')')
   glow.addColorStop(.48,'#49170b33');glow.addColorStop(1,'#0000')
   ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
   ctx.globalCompositeOperation='lighter'
   // Braided waves in three depths. The burst begins when the pieces meet.
   for(let k=0;k<3;k++){
     const x0=cx+(k===1?-1:1)*(1-charge)*w*.4
     const y0=cy+(k-1)*scale*13
     const amplitude=Math.min(w,h)*(.3-.24*charge+.21*pulse)
     for(let line=0;line<32;line++){
       const v=line/32
       ctx.beginPath()
       for(let j=0;j<=98;j++){
         const x=w*j/98,dx=(x-x0)/Math.max(w*.42,260),b=Math.abs(dx)
         const spread=clamp(b*1.6+.5*(1-charge))
         const drift=Math.sin(dx*3.1+v*.99-t*1.65+k*1.95)
         const yy=y0+amplitude*spread*(drift+Math.cos(dx*6.3+v*1.9+k+1.25*t)*.49-.25)
         ctx.lineTo(x,yy)
       }
       ctx.lineWidth=line%11?.65:1.35
       ctx.globalAlpha=(.16+.35*(1-v))*(1-.78*ease((t-.86)/1.6))
       ctx.strokeStyle=['#f3450f','#ff9040','#b52c0b'][k]
       ctx.stroke()
     }
   }
   for(const [a,b,z] of stars){
     const speed=clamp((t-.89)*(.65+z))
     const distance=(.025+(1-charge)*b+ease(speed)*b)*radius
     const angle=a+t*.09
     const x=Math.cos(angle),y=Math.sin(angle)
     ctx.globalAlpha=.65*z*(1-.7*speed)
     ctx.beginPath()
     ctx.moveTo(cx+x*distance,cy+y*distance)
     const tail=distance+1+z*(12*(1-charge)+36*speed*(1-speed))
     ctx.lineTo(cx+x*tail,cy+y*tail)
     ctx.strokeStyle=z>.77?'#ffce8c':'#f45120';ctx.lineWidth=z*1.55;ctx.stroke()
   }
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
   for(let i=0;i<3;i++){
     const p=ease((t-.12-i*.11)/.82),off=1-p
     const x=cx+(i===1?1:-1)*off*w*.71,y=cy+(i-1)*off*h*.35
     for(let n=9;n>0;n--){
       ctx.globalAlpha=.48*(1-n/10)*clamp(5*off+.4*(1-pulse))
       path(shapes[i],x+(i===1?1:-1)*n*scale*(off*6+.28),y+n*scale*.26)
       ctx.strokeStyle='#ff4b11';ctx.stroke()
     }
     path(shapes[i],x,y)
     const gradient=ctx.createLinearGradient(x-24*scale,y,x+24*scale,y)
     gradient.addColorStop(0,'#ec3610');gradient.addColorStop(.68,'#ff5719');gradient.addColorStop(1,'#ff8b4a')
     ctx.globalAlpha=1;ctx.fillStyle=gradient;ctx.fill()
     ctx.save();ctx.clip()
     const sweep=x+(t-1.43-i*.08)*scale*115
     const sheen=ctx.createLinearGradient(sweep-9*scale,y,sweep+6*scale,y+6*scale)
     sheen.addColorStop(0,'#ffffff00');sheen.addColorStop(.54,'#fff5bbcc');sheen.addColorStop(1,'#ffffff00')
     ctx.fillStyle=sheen;ctx.fillRect(x-25*scale,y-23*scale,52*scale,46*scale)
     ctx.restore()
   }
   if(t<3.35&&dialog.open)frame=requestAnimationFrame(draw)
 }
 function close(){
   cancelAnimationFrame(frame);clearTimeout(timer)
   removeEventListener('resize',measure)
   if(dialog.open)dialog.close()
   canvas.width=canvas.height=1
 }
 function play(){
   if(dialog.open)return
   dialog.showModal();measure();addEventListener('resize',measure)
   if(motion.matches){start=performance.now()-2200;draw(start+2200);cancelAnimationFrame(frame);return}
   start=performance.now()
   timer=setTimeout(close,3350)
   frame=requestAnimationFrame(draw)
 }
 dialog.addEventListener('cancel',close)
 dialog.querySelector('button[autofocus]').onclick=close
 motion.addEventListener('change',close)
 addEventListener('hashchange',close)
 addEventListener('pagehide',close)
 addEventListener('DOMContentLoaded',()=>{
   const b=document.getElementById('replay')
   b.hidden=false;b.onclick=play
 })
 if(location.hash||motion.matches||document.hidden)return
 try{
   if(sessionStorage.getItem('fmp.opening'))return
   sessionStorage.setItem('fmp.opening','1')
 }catch{}
 play()
})()
