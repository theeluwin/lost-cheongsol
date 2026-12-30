import {project,slots,W,H} from './stage.mjs'

// All anchors refer to the paws on the ground, in projected metres.
// Each path ends on dry ground clear of the next stretch of walking.
const sidesteps=[[.18,1.05],[1.12,-.49],[.12,.93],[.89,-2.05],[-.16,1.05]]
const clamp=t=>Math.max(0,Math.min(t,1))
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x)
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
export function ground(p){
 const [x,y]=project(p,.017)
 return [x*W/100,y*H/100]
}
const rest=slots.map(({p})=>ground(p))
const pathEdge=slots.map(({p},i)=>ground(p.map((v,k)=>v+sidesteps[i][k])))
export const waiting=i=>rest[i]

// Shared clock spans the last 24% of standing up and the short leave beat.
// Body rise is separate from paw depth, so a bounding cat's shadow stays put.
const split=.24*1.65/(.24*1.65+.45)
export function catPose({pos,side,take,point:origin,edge:dest},phase,t){
 const [x,y]=ground(pos)
 const palm=[x+side*.74,y+.274]
 const pet=phase==='pet'?t:1
 const exit=phase==='leave' ? split+(1-split)*t : split*clamp((pet-.76)/.24)
 const edge=dest?ground(dest):pathEdge[take]
 const welcome=ease(pet/.265)
 const travel=ease((exit-.13)/.71)
 const point=exit?mix(palm,edge,travel):mix(origin?ground(origin):rest[take],palm,welcome)
 const meet=take===1||take===3
 const approach=meet&&welcome<1?Math.sin(Math.PI*welcome):0
 const angle=2*Math.PI*(pet-.28)/.22
 const contact=ease((pet-.26)/.09)*ease((.77-pet)/.12)
 const nuzzle=.5*(1-Math.cos(angle))*contact
 const heart=ease((pet-.36)/.14)*ease((.94-pet)/.16)

 const turn=ease(exit/.22)*(1-ease((exit-.66)/.34))
 const reach=side*(edge[0]-palm[0])
 const look=turn*(reach>.08?1:.5)
 const gait=clamp((exit-.13)/.71)
 const step=2*gait%1
 const arc=4*step*(1-step)
 const rise=arc*(gait<.5 ? .105 : .075)
 const spring=Math.sin(2*Math.PI*step)
 const gather=ease(exit/.13)*(1-ease((exit-.13)/.15))
 const land=ease((exit-.74)/.10)*(1-ease((exit-.84)/.16))
 return {
  point,side,contact,nuzzle,heart,look,turn,
  walking:Math.max(turn,approach),
  lift:rise+.025*approach,
  stride:spring*turn+Math.sin(2*Math.PI*welcome)*approach,
  crouch:gather+land,
  underHand:pet>.16 && pet<.86
 }
}
