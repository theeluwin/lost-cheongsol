import {project,W} from './stage.mjs'
import {groundLayer,layers,setDepth} from './depth.mjs'
import {day} from './day.mjs'
import {evening} from './evening.mjs'
import {night} from './night.mjs'
const icon=key=>'<img alt="" draggable="false" src="'+key+'.svg">'
export function props($,scene,dots,reduced){
 const board=$('board'),id=scene.id
 for(const el of board.querySelectorAll('[data-prop]'))el.remove()
 function put(name,pos,size,html,z=.017,anchor=.5,layer=0){
  const el=document.createElement('div'),[x,y]=project(pos,z)
  el.className='scenery'
  el.dataset.prop=name
  el.ariaHidden='true'
  const rank=layer===0?layers.surface:layer===4?layers.detail:layer===3?layers.front:groundLayer(pos)
  el.style.cssText='width:'+size*100/W+'%;left:'+x+'%;top:'+y+'%;transform:translate(-50%,'+(-100*anchor)+'%);z-index:'+rank
  el.innerHTML=html
  board.insertBefore(el,$('points'))
  return el
 }
 if(id==='library'){
  // The render border in day_maps.py is 4 × 5 units on a 100 × 71 map.
  const post=document.createElement('img')
  post.src='post.webp';post.alt='';post.className='land'
  post.style.cssText='inset:24.5cqw auto auto 40.5%;width:4%;height:5cqw'
  post.style.zIndex=layers.front
  post.dataset.prop='scanner'
  board.append(post)
 }
 $('tracks').style.zIndex=layers.tracks
 $('points').style.setProperty('--paint',layers.mark)
 if(scene.water)setDepth($('spray'),scene.water)
 // A drop spot and its shadow stay painted on the road. Only the actual
 // sprite rises to the depth of its feet. The direction sticker stays flat.
 dots.forEach((dot,i)=>dot.style.setProperty('--ground',groundLayer(scene.slots[i].p)))
 const paint=({library:day,studio:day,festival:evening,harbor:evening,home:night})[id]?.({id,put,icon,reduced})
 return (step,t,pos)=>{if(step)paint?.(step,t,pos)}
}
