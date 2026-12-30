import {heading} from './stage.mjs'
import {story,items as inventory} from './content.mjs'

// A sign or a cone changes the road. Portable objects work only once reached.
export function trip(scene,board){
 const {lines,results}=story[scene.id]
 const steps=[],bag=new Set()
 let pos=scene.start,face=scene.start[0]>0?-19:21
 function turn(to){
  const delta=((to-face+540)%360)-180
  if(Math.abs(delta)>1)steps.push({type:'turn',pos,from:face,face:face+delta,duration:Math.abs(delta)/620+.036})
  face=to
 }
 function lookAt(point){turn(heading(pos,point))}
 function go(next,run=true){
  const dist=Math.hypot(next[0]-pos[0],next[1]-pos[1])
  if(dist<.001)return
  lookAt(next)
  const prev=steps.at(-1),type=run?'run':'walk'
  const offset=prev?.type===type?prev.offset+prev.dist:0
  steps.push({type,pos,next,face,duration:dist/(run?4.4:1.95),dist,offset})
  pos=next
 }
 function say(speech,duration=1,extra={}){
  steps.push({type:'say',pos,face,duration,speech,...extra})
 }
 // A cue across a junction gets the same glance as the cat on campus.
 // Look at the actual ground position before starting along the chosen road.
 function notice(i,speech,duration,extra={}){
  const target=scene.slots[i].p
  lookAt(target)
  const d=Math.hypot(target[0]-pos[0],target[1]-pos[1])
  const tilt=Math.min(25,Math.atan2(1.14,d)*180/Math.PI)
  steps.push({type:'notice',pos,face,duration:.15,tilt})
  say(speech,duration,{tilt,spot:i,...extra})
 }
 // An item already collected can change the spoken line or the hint.
 function finish(result,{speech,hint,...extra}={}){
  const ending=results[result]
  turn(9)
  say(speech??ending.speech,result==='clear'?1.28:1.12,{result,...extra})
  return {steps,result,summary:[ending.title,'“'+(hint??ending.hint)+'”']}
 }
 function pass(i,run=true,extra={}){
  const {p}=scene.slots[i],item=board[i]
  go(p,run)
  if(!item||item==='sign'||item==='cone'||bag.has(item))return
  bag.add(item)
  let line=inventory[item].pickup,event=''
  if((item==='battery'||item==='mic')&&bag.has('battery')&&bag.has('mic')){
   line=lines.check;event='check'
  }
  if((item==='phones'||item==='tape')&&bag.has('phones')&&bag.has('tape')){
   line=lines.beat;event='beat'
  }
  say(line,.82,{take:i,item,collect:true,event,ring:item==='phone',...extra})
 }
 return {go,pass,turn,lookAt,say,notice,finish,has:key=>bag.has(key)}
}
