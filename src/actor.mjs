import {pose} from './model/pose.mjs'
import {hop} from './model/hop.mjs'
import {AnimationMixer} from 'three'
import {METRES} from './model/rig.mjs'
import {gaits} from './model/motion.mjs'
import {wet} from './model/wet.mjs'
import {render,paint} from './model/still.mjs'
import {sit} from './model/sit.mjs'
import {pet} from './model/pet.mjs'
import {weather,unit,pitch,sprayAt} from './rain.mjs'
import {outfit} from './accessories.mjs'
import {project,W} from './stage.mjs'
import {setDepth} from './depth.mjs'

const cy=1.12
const toCss=m=>(100*m/W)+'cqw'
export function viewport(width,dpr,shared,zoom=1){
 // Sample at the largest supported zoom. Keep the same backing buffer while
 // panning and zooming, including the moment playback switches to tracking.
 const scale=Math.max(1,width/W*zoom),density=scale*dpr
 const ppm=Math.round(Math.min(204,shared?Math.max(138,1.45*density):Math.max(100,1.04*density)))
 const h=Math.round(ppm*(shared?6.72:3.2)),w=Math.round(ppm*(shared?5.9:2.4))
 return {w,h,ppm,aa:shared?1:2}
}

// Locate the lowest point of the heel or toe in the blended pose. Linear
// pelvis translation with nonlinear joint rotations otherwise sinks a foot
// up to 5 cm into the path in the middle of the first or last stride.
function sole(bone){
 bone.updateWorldMatrix(true,false)
 const m=bone.matrixWorld.elements
 return m[13]+METRES*(Math.min(-30*m[9],91*m[9])-64*m[5])
}

export function makeStride(model){
 const mixer=new AnimationMixer(model)
 const hips=model.getObjectByName('Hips')
 const left=model.getObjectByName('FootL'),right=model.getObjectByName('FootR')
 const clips={walk:model.animations[0],run:model.animations[1]}
 let current='',action,rest
 function reset(){
  if(rest!==undefined){hips.position.y=rest;rest=undefined}
 }
 function sample(gait,distance,weight){
  reset()
  if(gait!==current){
   mixer.stopAllAction()
   current=gait
   if(gait)action=mixer.clipAction(clips[gait]).reset().play()
  }
  if(!gait)return
  const clip=clips[gait],cycle=gaits[clip.name]
  // Begin near mid-stance, so the first support foot starts underneath the
  // body. Distance controls phase even on partial strides or eased movement.
  const phase=(distance/(cycle.stride*unit)+cycle.reach/cycle.stride)%1
  action.setEffectiveWeight(weight)
  mixer.setTime(phase*clip.duration)
  if(weight>0&&weight<1){
   const low=Math.min(sole(left),sole(right))
   if(low<0){rest=hips.position.y;hips.position.y-=low}
  }
 }
 return {sample,reset,stop(){sample('',0,0)}}
}
function surface(el){
 const ctx=el.getContext('2d'),buffers={}
 let data,mapWidth
 return (model,view,props=null,yaw=0)=>{
  const {w,h,ppm,aa}=view
  if(el.width!==w||el.height!==h||!data||mapWidth!==W){
   mapWidth=W
   el.width=w;el.height=h
   el.style.width=toCss(w/ppm);el.style.height=toCss(h/ppm)
   el.style.left=toCss(-w/ppm/2)
   el.style.top=toCss(-h/ppm/2-cy*Math.cos(pitch*Math.PI/180))
   data=null
  }
  const pixels=render(model,{w,h,yaw,cy:cy/unit,size:h/ppm/unit,tilt:pitch,aa,soft:true,props,buffers})
  if(!data||data.data.buffer!==pixels.buffer)data=new ImageData(pixels,w,h)
  paint(ctx,data,buffers)
 }
}
export function makeActor($,camera,model,cat){
 const stride=makeStride(model),hero=$('hero'),speech=$('speech'),spray=$('spray')
 const actor=surface($('avatar')),water=surface($('water'))
 const normal={},shared={},jet={}
 let source=sprayAt,mapWidth=W,items=new Set(),freeHand=1
 let poseId='',state,waterFrame=-1
 function resize(){
  mapWidth=W
  const width=camera.baseWidth?.()||$('board').offsetWidth,dpr=devicePixelRatio||1
  const zoom=camera.maxZoom?.()||1
  Object.assign(normal,viewport(width,dpr,false,zoom))
  Object.assign(shared,viewport(width,dpr,true,zoom))
  const size=Math.max(320,Math.min(768,Math.round(5.2*width*dpr*zoom/W)))
  Object.assign(jet,{w:size,h:size,ppm:size/5.2,aa:1})
  poseId='';waterFrame=-1
  if(state)draw(...state)
 }
 resize()
 window.addEventListener('resize',resize)
 function draw(time,pos,yaw,gait='',distance=0,cover=0,action='',progress=0,side=1,weight=1){
  state=[time,pos,yaw,gait,distance,cover,action,progress,side,weight]
  camera.pan(pos)
  cat.depth(pos)
  const [x,y]=project(pos,.017)
  setDepth(hero,pos)
  speech.style.transform=hero.style.transform='translate3d('+x+'cqw,'+(y*.71)+'cqw,0)'
  const near=source&&Math.abs(pos[0]-source[0])<1.13&&pos[1]>-1.66&&pos[1]<2.05
  spray.hidden=!source||near
  const fade=action==='park'?progress*progress*(3-2*progress):0
  const amplitude=gait?Math.min(1-fade,Math.max(0,weight)):0
  const id=[gait,distance,amplitude,Math.round(yaw*2),near?Math.floor(time*25):0,cover,near?pos[1]:0,near?pos[0]:0,action,progress,side].join('/')
  if(id===poseId)return
  poseId=id
  stride.sample(gait,distance,amplitude)
  let restore
  if(action==='notice'){
   const head=model.getObjectByName('Head'),q=head.quaternion.clone()
   head.rotateX(progress*Math.PI/180)
   restore=()=>head.quaternion.copy(q)
  }
  if(action==='hop')restore=hop(model,progress)
  if(action==='photo'||action==='portrait')restore=pose(model,progress,action==='portrait')
  if(action==='wet')restore=wet(model,progress)
  if(action==='pet')restore=pet(model,progress,side)
  if(action==='sit')restore=sit(model,progress)
  if(action==='sleep')restore=sit(model,1,progress)
  const gear=near||items.size||cover?outfit(model,items,freeHand,{
   pos,time,yaw,cover,gait,amplitude,action,progress,source:near?source:null
  }):null
  actor(model,near?shared:normal,gear?.props,yaw)
  gear?.restore();restore?.();stride.reset()
 }
 function droplets(time){
  if(spray.hidden||waterFrame===Math.floor(time*22))return
  waterFrame=Math.floor(time*22)
  water(null,jet,weather(source,time,null,0,null,source))
 }
 function equip(list,petSide=1){
  items=new Set([...list].filter(k=>k==='phones'||k==='umbrella'||k==='mic'||k==='shoes'||k==='band'))
  freeHand=petSide<0?-1:1
  poseId=''
 }
 function setWater(p){
  source=p;waterFrame=-1;poseId=''
  if(mapWidth!==W){state=null;resize()}
 }
 return {draw,droplets,equip,setWater,pause(){state=null;stride.stop();poseId=''}}
}
