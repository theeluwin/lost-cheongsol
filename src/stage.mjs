import {stages,story,items as inventory} from './content.mjs'

export const {bench,start,slots}=stages.campus
export const items=Object.fromEntries(stages.campus.tools.map(key=>[key,inventory[key]]))
export const {results}=story.campus
const {points,lines}=story.campus

// Replacing an occupied slot swaps two objects already on the board.
export function place(state,item,slot){
  const next=state.slice(),from=state.indexOf(item)
  if(from!==-1)next[from]=slot<0?null:state[slot]
  if(slot>=0)next[slot]=item
  return next
}
export let W=stages.campus.width,H=W*.71
export function projectionWidth(width){W=width;H=W*.71}
const len=Math.hypot(.435,.9),u=.9/len,v=.435/len
const st=.77/Math.hypot(len,.77),ct=len/Math.hypot(len,.77)
// Local offsets keep their input unit (metres in the world, cm in SVGs).
export function projectedOffset(x,y,z=0){
  return [u*x+v*y,(v*x-u*y)*st-z*ct]
}
export function project([x,y],z=.017){
  return [50+(u*x+v*y)*100/W,50+((v*x-u*y)*st+(.62-z)*ct)*100/H]
}
export function heading(from,to){
  return Math.atan2(to[1]-from[1],to[0]-from[0])*180/Math.PI+64.2
}
export function plan(slotsState){
  const steps=[]
  let pos=start,face=21,full=false,covered=false,held=false
  function turn(to){
    const delta=((to-face+540)%360)-180
    if(Math.abs(delta)>1)steps.push({type:'turn',pos,from:face,face:face+delta,duration:Math.abs(delta)/420+.045,held})
    face=to
  }
  function go(next,run=true){
    const dx=next[0]-pos[0],dy=next[1]-pos[1],dist=Math.hypot(dx,dy)
    turn(heading(pos,next))
    const prev=steps.at(-1),type=run?'run':'walk'
    const offset=prev?.type===type?prev.offset+prev.dist:0
    steps.push({type,pos,next,face,duration:dist/(run?4.4:1.95),dist,held,offset})
    pos=next
  }
  function say(speech,duration=.82,extra={}){
    steps.push({type:'say',pos,face,duration,speech,held,...extra})
  }
  function pass(i,run=true){
    const point=slots[i].p,item=slotsState[i]
    if(item==='cat'){
      // Finish looking down the branch before reacting.
      turn(heading(pos,point))
      const side=i===3?-1:1
      const tilt=Math.min(30,Math.atan2(1.29,Math.hypot(point[0]-pos[0],point[1]-pos[1]))*180/Math.PI)
      steps.push({type:'notice',pos,face,duration:.26,tilt,meow:true})
      say(lines.seeCat,.80,{tilt})
      const near=i===1?[point[0]-.56,point[1]-.28]:
                 i===3?[point[0]+.68,point[1]+.26]:[point[0]-.8,point[1]]
      go(near,true)
      turn(55*side)
      steps.push({type:'pet',pos,face,duration:1.65,side,take:i,item})
      steps.push({type:'leave',pos,face,duration:.45,side,take:i})
      return
    }
    go(point,run)
    if(item==='snack'){full=true;say(lines.snack,.78,{take:i,item})}
    if(item==='umbrella'){covered=true;say(lines.umbrella,.64,{take:i,item})}
  }
  function finish(result,msg){
    turn(9);say(msg,1.34,{result});return {steps,result}
  }
  const cat=slotsState.indexOf('cat')
  pass(0)
  go(points.storeFork)
  if(cat===2 || (cat!==1&&!full)){
    if(cat!==2)say(lines.seeStore,.75)
    pass(2,true)
    if(cat===2){turn(heading(pos,points.store));say(lines.seeStore,.95)}
    go(points.store,true)
    return finish(cat===2?'distraction':'store',lines.extraBag)
  }
  pass(1)
  if(cat===1)go(slots[1].p,false)
  if(!covered){
    go(points.splash)
    turn(9)
    say(lines.drenched,1.75,{result:'wet',wet:true})
    return {steps,result:'wet'}
  }
  turn(heading(pos,points.benchFork))
  held=true
  steps.push({type:'open',pos,face,duration:.5,held})
  go(points.benchFork,false)
  steps.push({type:'close',pos,face,duration:.5,held})
  held=false
  if(cat===4){
    pass(4);go(points.lab,false)
    return finish('clear',lines.seminar)
  }
  if(cat!==3)say(lines.bench,.78)
  pass(3);go(bench,false)
  steps.at(-1).park=true
  turn(-25.8)
  steps.at(-1).park=true
  steps.push({type:'sit',pos,face,duration:.88})
  const result=cat===3?'nap':'rest'
  say(result==='nap'?lines.sleepy:lines.rest,1.66,{seated:true,nap:true,result})
  return {steps,result}
}
