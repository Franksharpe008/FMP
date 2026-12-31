// Original deterministic CPU reference scene. No plugins or external assets.
const tau=2*Math.PI
const clamp=x=>Math.min(255,Math.max(0,Math.round(x)))
function field(w,h,frame){
  const t=tau*frame/96, balls=[]
  for(let ring=0;ring<4;ring++){
    const n=18+ring*6,tilt=ring*.87+t, a=1.44+.31*ring
    for(let j=0;j<n;j++){
      const angle=j*tau/n+(ring%2?-t:t), x=Math.cos(angle)*a
      const y=Math.sin(angle)*a*.27, z=Math.sin(angle)*a*.96
      const scale=h*.94/(5.9-z)
      const r=scale*(.074+.078*(.5+.5*Math.cos(j*tau*3/n+t*2))**3)
      const color=ring===1?[253,103,41]:ring===2?[76,183,227]:[191,216,234]
      balls.push([w/2+(x*Math.cos(tilt)-y*Math.sin(tilt))*scale,h/2+(y*Math.cos(tilt)+x*Math.sin(tilt))*scale,z,r,color])
    }
  }
  balls.push([w/2,h/2,0,h*.132,[245,85,29]])
  return balls.sort((a,b)=>a[2]-b[2])
}
export function background(w,h){
  const data=Buffer.alloc(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4, g=1/(1+((x-w*.44)**2+(y-h*.38)**2)/(h*h*.16))
    data[i]=4+g*12;data[i+1]=7+g*19;data[i+2]=15+g*29;data[i+3]=255
  }
  return data
}
export function draw(w,h,frame,clip=true,plate=null){
  const data=plate?Buffer.from(plate):background(w,h)
  for(const [cx,cy,z,r,color] of field(w,h,frame)){
    const left=clip?Math.max(0,Math.floor(cx-r)):0, right=clip?Math.min(w,Math.ceil(cx+r)):w
    const top=clip?Math.max(0,Math.floor(cy-r)):0, bottom=clip?Math.min(h,Math.ceil(cy+r)):h
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const nx=(x+.5-cx)/r,ny=(y+.5-cy)/r,s=nx*nx+ny*ny
      if(s>=1)continue
      const nz=Math.sqrt(1-s), light=Math.max(0,-.46*nx-.72*ny+.49*nz)
      const rim=(1-nz)**3, spec=240*Math.max(0,-.29*nx-.42*ny+.86*nz)**50
      const i=(y*w+x)*4,alpha=Math.min(1,(1-s)*r*.55)
      for(let c=0;c<3;c++){
        const value=color[c]*(.13+.89*light)+spec+rim*(100+60*c)
        data[i+c]=clamp(data[i+c]*(1-alpha)+value*alpha)
      }
    }
  }
  return data
}
export async function* render({from,to,width,height}){
  for(let f=from;f<=to;f++)yield draw(width,height,f,true)
}
