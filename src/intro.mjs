import {AnimationMixer} from 'three'
import {createModel} from './model/cheongsol.mjs'
import {render,paint} from './model/still.mjs'
import {unit} from './rain.mjs'

const deg=Math.PI/180
const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t)
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))

// Project a walk on the short path using the orthographic camera in art/intro.py.
const azimuth=14*deg,elevation=25*deg
const u=m=>m*100/8.6+'cqw'
function walk($,model,reduced){
 const el=$('portrait'),walker=$('walker'),ctx=el.getContext('2d')
 const mixer=new AnimationMixer(model),clip=model.animations[0]
 const action=mixer.clipAction(clip).play()
 const head=model.getObjectByName('Head')
 const buffers={},ppm=Math.max(128,Math.min(190,Math.round($('garden').clientWidth/8.6*devicePixelRatio*1.25)))
 const w=2*ppm,h=Math.round(2.8*ppm),cy=1.02
 el.width=w;el.height=h
 el.style.cssText='width:'+u(w/ppm)+';height:'+u(h/ppm)+';left:'+u(-w/ppm/2)+';top:'+u(-h/ppm/2-cy*Math.cos(elevation))
 let image,anim,previous=0,clock=.76
 // Walk three steps, pause to glance toward the viewer, then turn back.
 function draw(seconds){
  const half=3.75,cycle=seconds%(2*half),left=cycle>=half
  const t=cycle%half,dir=left?-1:1,walkTime=2.16
  const yaw0=left?-104:76,yaw1=left?76:-104
  const a=Math.min(1,t/walkTime),r=.12
  const progress=(a<r?a*a/(2*r):a>1-r?1-r-(1-a)**2/(2*r):a-r*.5)/(1-r)
  const x=(progress-.5)*2.415*dir
  const y=Math.sin(azimuth)*Math.sin(elevation)*x+(.99-.016)*Math.cos(elevation)
  walker.style.transform='translate3d('+u(Math.cos(azimuth)*x)+','+u(y)+',0)'
  const weight=smooth(t/.18)*smooth((walkTime-t)/.22)
  action.setEffectiveWeight(weight)
  mixer.setTime((progress*1.5+.24)*clip.duration)
  const glance=smooth((t-walkTime+.10)/.57),turn=smooth((t-half+.57)/.57)
  const yaw=yaw0+(-dir*10-yaw0)*glance+(yaw1+dir*10)*turn
  const save=head.quaternion.clone()
  head.rotateY(-dir*(left?32:22)*deg*weight)
  head.rotateX(-9*deg)
  head.rotateZ(dir*10*deg*glance*(1-turn))
  const rgba=render(model,{w,h,yaw,tilt:25,cy:cy/unit,size:h/ppm/unit,aa:2,soft:true,buffers})
  head.quaternion.copy(save)
  image??=new ImageData(rgba,w,h)
  paint(ctx,image,buffers)
 }
 function tick(now){
  if(now-previous>=1000/36){
   clock+=Math.min(.1,(now-previous)/1000)
   previous=now
   draw(clock)
  }
  anim=requestAnimationFrame(tick)
 }
 draw(reduced?2.82:clock)
 if(!reduced)anim=requestAnimationFrame(tick)
 return ()=>{cancelAnimationFrame(anim);mixer.stopAllAction()}
}
export async function openTitle($,reduced,enter){
 const model=createModel()
 await frame()
 for(const [x,y,w] of [[-16,27,5],[2,47,4],[12,7,3.2],[39,92,3.2],[80,18,6],[95,76,4],[108,39,4],[121,93,5],[-29,96,4],[70,105,3.2]]){
  const wave=document.createElement('i')
  wave.style.cssText='left:'+x+'%;top:'+y+'%;--width:'+w+'%;animation-delay:-'+(x+37)/10+'s'
  $('waves').append(wave)
 }
 let resume
 function show(){
  $('screen').setAttribute('inert','')
  document.body.style.backgroundColor=''
  document.title='청솔아, 어디 가?'
  $('intro').hidden=false
  const stop=walk($,model,reduced)
  $('start').onclick=()=>{
   stop()
   $('start').onclick=null
   $('intro').hidden=true
   $('screen').removeAttribute('inert')
   resume??=enter(model,show)
   resume()
  }
 }
 show()
 $('loading').hidden=true
}
