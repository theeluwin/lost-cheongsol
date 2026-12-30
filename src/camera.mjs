import {project,W} from './stage.mjs'
const clamp=(n,max)=>Math.min(max,Math.max(-max,n))
const between=(n,a,b)=>Math.max(a,Math.min(n,b))
export function layout(w,h,top,bottom,portrait){
 const usable=Math.max(130,h-top-bottom)
 const width=Math.min(w*(portrait?1.064:1.01),usable*1.49)
 return {width,x:w/2,y:top+usable*.5,usable}
}
export function bounds(g,w,h,z){
 return [Math.max(.165*g.width,(g.width*z-w)*.5+110),Math.max(.115*g.width,(.71*g.width*z-h)*.5+70)]
}
// Leave the junction in view while keeping the hero and speech bubble on screen.
export function follow(g,[u,v],zoom){
 const px=(u-50)*.01*g.width*zoom,py=(v-50)*.0071*g.width*zoom
 const mx=Math.min(g.x*.53,g.width*.31),my=g.usable*.2
 const weight=1-1/zoom**1.55
 return [between(-px*weight,-mx-px,mx-px),between(-py*weight,-my*.62-py,my-py)]
}
export function pivot(cx,cy,x,y,ratio){
 return [cx-(cx-x)*ratio,cy-(cy-y)*ratio]
}
// Maintain a similar scale per metre and respect physical pixel density.
export function zoomRange(g,world,portrait,pixels,dpr){
 const width=Math.min(g.width,pixels/Math.max(1,dpr))
 const native=pixels/(Math.max(1,dpr)*width)
 const wanted=world<24?(portrait?1.075:1.16):portrait?2.04:world/21.7
 const max=Math.max(1,Math.min(wanted*(portrait?1.3:1.23),native))
 return {base:Math.min(wanted,max),max,width}
}
export function makeCamera($,clear){
 const area=$('area'),board=$('board'),reset=$('center')
 const portrait=matchMedia('(orientation:portrait) and (max-aspect-ratio:85/100)')
 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 let geo,w,h,motion,tracking=false,x=0,y=0,z=1,dx=0,dy=0,dz=1,manual=false
 let revision=0,lastZoom,pos,stage='edit',changed=false,pinch,limits={base:1,max:1}
 const fingers=new Map()
 function frame(dt,immediate=false){
  const a=immediate||reduce.matches||motion?1:1-Math.exp(-dt*10)
  if(!changed&&Math.abs(dx-x)+Math.abs(dy-y)+Math.abs(dz-z)*geo.width<.04)return false
  changed=false
  revision++
  x+=a*(dx-x);y+=a*(dy-y);z+=a*(dz-z)
  if(Math.abs(dz-z)<.00003)z=dz
  // Reflow only on zoom. Never magnify a rasterised compositor layer.
  if(z!==lastZoom){
   board.style.width=geo.width*z+'px'
   board.style.setProperty('--view-scale',z)
   lastZoom=z
  }
  const round=p=>Math.round(p*devicePixelRatio)/devicePixelRatio
  board.style.transform='translate3d('+round(geo.x-geo.width*z*.5+x)+'px,'+round(geo.y-geo.width*z*.355+y)+'px,0)'
  return true
 }
 function sync(){
  const [mx,my]=bounds(geo,w,geo.usable,dz)
  dx=clamp(dx,mx);dy=clamp(dy,my)
  changed=true;reset.hidden=!manual
 }
 function focus(){
  if(manual||motion||stage==='end')return
  dz=limits.base
  tracking=W>25
  ;[dx,dy]=tracking&&pos?follow(geo,project(pos),dz):[0,0]
  sync()
 }
 function resize(){
  w=area.clientWidth;h=area.clientHeight
  const bottom=h-$('hud').getBoundingClientRect().top
  const top=parseFloat(getComputedStyle($('screen')).paddingTop)||0
  geo=layout(w,h,top,bottom,portrait.matches)
  const pixels=$('land').naturalWidth||3600
  limits=zoomRange(geo,W,portrait.matches,pixels,devicePixelRatio)
  geo.width=limits.width
  dz=Math.min(limits.max,dz)
  lastZoom=null
  focus();sync();frame(0,true)
 }
 function recenter(){manual=false;focus()}
 function scaleAt(scale,cx,cy,from={x,y,z}){
  if(stage==='end')return
  dz=between(scale,1,limits.max)
  if(dz===from.z&&!pinch)return
  manual=true
  ;[dx,dy]=pivot(cx-geo.x,cy-geo.y,from.x,from.y,dz/from.z)
  if(dz===1){dx=dy=0}
  sync()
 }
 reset.onclick=recenter
 area.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||stage==='end'||motion||!e.deltaY)return
  e.preventDefault()
  scaleAt(dz*Math.exp(-e.deltaY*(e.deltaMode ? .045 : .0018)),e.clientX,e.clientY,{x:dx,y:dy,z:dz})
 },{passive:false})
 function distance(){
  const [a,b]=[...fingers.values()]
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 area.addEventListener('pointerdown',e=>{
  if(stage==='end'||e.button!==0||e.target.closest('button')||fingers.size>=2)return
  if(!e.isPrimary&&!motion)return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  area.setPointerCapture(e.pointerId)
  if(fingers.size===2){
   pinch={...distance(),from:{x,y,z}};motion.dragging=true
  }else motion={sx:e.clientX,sy:e.clientY,x,y,dragging:false}
 })
 area.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pinch){
   const now=distance()
   scaleAt(pinch.from.z*now.d/pinch.d,pinch.x,pinch.y,pinch.from)
   dx+=now.x-pinch.x;dy+=now.y-pinch.y;sync();frame(0,true)
   return
  }
  const a=e.clientX-motion.sx,b=e.clientY-motion.sy
  if(!motion.dragging&&Math.hypot(a,b)<5)return
  motion.dragging=manual=true;area.classList.add('moving')
  dx=motion.x+a;dy=motion.y+b;sync();frame(0,true)
 }
 area.onpointerup=area.onpointercancel=area.onlostpointercapture=e=>{
  if(!fingers.delete(e.pointerId))return
  if(pinch){
   pinch=null
   const [[id,p]]=[...fingers]
   motion={sx:p.x,sy:p.y,x,y,dragging:true}
   return
  }
  if(!motion.dragging&&e.type==='pointerup')clear()
  area.classList.remove('moving');motion=null;focus()
 }
 function scrollDrag(px,py,dt){
  if(dz<1.025||motion||stage!=='edit'||(W<24&&dz<=limits.base))return
  const velocity=(v,limit)=>Math.sign(v)*Math.max(0,Math.min(1,(Math.abs(v)-limit+40)/40))
  const sx=velocity(px-geo.x,geo.x),sy=velocity(py-geo.y,geo.usable/2)
  if(!sx&&!sy||py>geo.y+geo.usable/2+8)return
  manual=true;dx-=sx*dt*430;dy-=sy*dt*430;sync()
 }
 window.addEventListener('keydown',e=>{
  if($('screen').hasAttribute('inert')||$('picker').open||stage==='end'||e.altKey||e.ctrlKey||e.metaKey||motion)return
  if(e.key==='Home'){e.preventDefault();recenter();return}
  if(e.key==='+'||e.key==='='||e.key==='-'){
   e.preventDefault();scaleAt(dz*(e.key==='-' ? .8 : 1.25),geo.x,geo.y);return
  }
  const delta={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
  if(!delta)return
  e.preventDefault();manual=true;dx+=35*delta[0];dy+=35*delta[1];sync()
 })
 window.addEventListener('resize',resize)
 resize()
 return {frame,resize,scrollDrag,get revision(){return revision},maxZoom:()=>limits.max,baseWidth:()=>geo.width,pan(p){if(pos===p)return;pos=p;if(tracking)focus()},set(mode){
  if(motion){
   for(const id of fingers.keys())if(area.hasPointerCapture(id))area.releasePointerCapture(id)
   fingers.clear();pinch=null
   motion=null;area.classList.remove('moving')
  }
  stage=mode
  if(mode==='end'){dx=x;dy=y;dz=z;tracking=false;return}
  manual=false
  focus()
 }}
}
