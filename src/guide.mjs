import {project,W} from './stage.mjs'
import {signals} from './content.mjs'
export {signals}

// A tempting wrong turn is still a valid cue. Only preview one exit.
const origins=Object.fromEntries(Object.entries(signals).map(([k,forks])=>[
 k,new Map(forks.flatMap(([origin,...slots])=>slots.map(i=>[i,origin])))
]))
export const trailOrigin=(key,slot)=>origins[key]?.get(slot)
export function attracts(board,i,...keys){
 const key=board[i]
 return keys.includes(key)&&!!trailOrigin(key,i)
}
// A flame on an exit wins the first turn. When collected under the lamp
// instead, the ringing bell can pull her away from the smell of the stall.
export function nightLane(flame,bell){
 if(flame===0){
  if(bell===5)return 5
  return bell===3||bell===4||bell===8?3:1
 }
 return flame===1||flame===3||flame===5?flame:-1
}
function bellVisible(board,slot){
 // Dragging an already placed bell onto the flame swaps their locations.
 const flame=board[slot]==='flame'?board.indexOf('bell'):board.indexOf('flame')
 const lane=nightLane(flame,slot)
 if(slot===1||slot===3||slot===5)return flame===0
 return lane===1?slot===2:lane===3?slot===4||slot===8:lane===5&&slot===7
}
const shoe='<path d="M-1 -1.7Q.3 -3.1 2.8 -2.45C6 -1.6 5.3 2.7 2.6 2.8Q-.8 2.85 -1 1Z M-2.2 -1.7V1.7C-5.9 2.1 -5.8 -2.1 -2.2 -1.7Z"/>'
const paw='<ellipse cx="-1.6" rx="2.95" ry="3.1"/><circle cx="1.4" cy="-3.85" r="1.17"/><circle cx="3.7" cy="-1.4" r="1.22"/><circle cx="3.7" cy="1.4" r="1.22"/><circle cx="1.4" cy="3.85" r="1.17"/>'
const tip='<path d="M-6 -6.6 Q-5.3 -8 -3.6 -6.9 L2 -1.55 Q3.4 0 2 1.55 L-3.6 6.9 Q-5.6 8.4 -6.4 6 L-2.8 0Z"/>'
export function previewTrail(ink,scene,key,slot,board){
 const from=key==='bell'&&board&&!bellVisible(board,slot)?null:trailOrigin(key,slot)
 const signature=from?scene.id+'-'+key+'-'+slot:''
 if(ink.dataset.trail===signature)return
 ink.dataset.trail=signature
 if(!from){ink.replaceChildren();return}
 const [x,y]=project(from)
 const [u,v]=project(scene.slots[slot].p)
 const dx=(u-x)*10,dy=(v-y)*7.1
 const length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI
 // Keep the chevron clear of the enlarged drop ellipse and the item above
 // it. On short exits, pull the first step back into the intersection.
 const size=Math.min(1.58,35/W)
 const clearance=Math.max(25-6*Math.abs(dy/length),dy>0?27:0)*size
 const last=length-clearance
 const start=Math.min(-5*size,last-13*size)
 const n=Math.max(1,Math.min(4,Math.round((last-start)/(15*size))))
 const stride=(last-start)/n
 const scale=Math.min(size,stride/13)
 const color=scene.id==='home'?'#ffdd77':key==='sign'?'#56429c':'#ad3654'
 let trail=''
 for(let i=0;i<n;i++){
  const offset=start+i*stride
  trail+='<g transform="translate('+offset+' 0) scale('+scale+' '+(i%2?-scale:scale)+') translate(0 3.1)" style="--i:'+i+'">'+(key==='ball'?paw:shoe)+'</g>'
 }
 trail+='<g transform="translate('+last+' 0) scale('+scale+')" style="--i:'+n+'">'+tip+'</g>'
 ink.innerHTML='<svg viewBox="0 0 1000 710" fill="'+color+'"><g transform="translate('+x*10+' '+y*7.1+') rotate('+angle+')">'+trail+'</g></svg>'
}
