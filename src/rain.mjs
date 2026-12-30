// World-space water, articulated canopy and grip. +Y points toward the second junction.
import {Quaternion,Vector3,Euler} from 'three'
import {METRES} from './model/cheongsol.mjs'
export const unit=1.61/880
export const sprayAt=[-2.24,.28], pitch=Math.atan2(.77,Math.hypot(.435,.9))*180/Math.PI
const {cos,sin,PI,hypot,min}=Math
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const V=(x,y,z)=>new Vector3(x,y,z)
const along=(a,b,t)=>a.clone().lerp(b,t)
const water=0x65bbdf,foam=0xdff9ff,highlight=0x93dbef
// The same cross sections recur in every jet, grip and accessory.
const rings=new Map()
function ring(n){
 if(!rings.has(n))rings.set(n,Array.from({length:n},(_,k)=>{
  const angle=k*2*PI/n
  return [cos(angle),sin(angle)]
 }))
 return rings.get(n)
}
// Small indexed triangle buffer, projected once per frame by the avatar renderer.
export class Batch{
 constructor(){this.out=[];this.f=[];this.unit=unit}
 pt(p,c){
  const i=this.out.length/6
  this.out.push(p.x,p.y,p.z,c>>16,c>>8&255,c&255);return i
 }
 tube(a,b,r,col,end=r,n=6){
  const D=b.clone().sub(a).normalize()
  const A=V(0,1,0)
  if(Math.abs(D.y)>.93)A.set(1,0,0)
  A.cross(D).normalize()
  const B=D.clone().cross(A)
  const i=this.out.length/6,circle=ring(n),axis=V(),point=V()
  for(let k=0;k<n;k++){
   const [c,s]=circle[k]
   axis.copy(A).multiplyScalar(c).addScaledVector(B,s)
   this.pt(point.copy(a).addScaledVector(axis,r),col)
   this.pt(point.copy(b).addScaledVector(axis,end),col)
   const j=i+2*k,l=i+2*((k+1)%n)
   this.f.push(j,j+1,l,j+1,l,l+1,i+1,j+1,l+1,i,l,j)
  }
 }
 drop(p,r,c){
  const i=this.out.length/6,point=V()
  for(const k of [-1,1]){
   this.pt(point.set(p.x+k*r,p.y,p.z),c)
   this.pt(point.set(p.x,p.y+k*r,p.z),c)
   this.pt(point.set(p.x,p.y,p.z+k*r*1.2),c)
  }
  for(const j of [i,i+3])for(const k of [i+1,i+4])
    this.f.push(j,k,i+2,j,k,i+5)
 }
}
function rot(x,y,z){return new Quaternion().setFromEuler(new Euler(x*PI/180,y*PI/180,z*PI/180,'YXZ'))}
// Convert the model's Y-up, +Z-forward axes to the map's XY plane.
// The renderer projects both sets of triangles into one shared depth buffer.
const north=180-Math.atan2(.435,.9)*180/PI
export function stageVector(p,yaw=north,target=V()){
 const angle=(yaw-north)*PI/180,c=cos(angle),s=sin(angle)
 return target.set(-c*p.x-s*p.z,-s*p.x+c*p.z,p.y)
}
export function palm(model,side,yaw){
 const hand=model.getObjectByName(side>0?'HandL':'HandR')
 const v=hand.localToWorld(V(4*side,-33,0).multiplyScalar(METRES)).multiplyScalar(unit/METRES)
 return stageVector(v,yaw)
}
// Use the free hand so she can still stroke the cat after crossing the path.
export function raise(model,amount,side=-1,yaw){
 const suffix=side>0?'L':'R'
 const upper=model.getObjectByName('UpperArm'+suffix),fore=model.getObjectByName('Forearm'+suffix)
 const qa=upper.quaternion.clone(),qb=fore.quaternion.clone()
 const bend=smooth(amount*1.56)
 upper.quaternion.slerp(rot(-22,0,5*side),bend)
 fore.quaternion.slerp(rot(-91,0,-6*side),bend)
 return {grip:palm(model,side,yaw),restore(){upper.quaternion.copy(qa);fore.quaternion.copy(qb)}}
}
// Closed mitt around the handle, in the same colour as the skinned palm.
export function grasp(m,grip,shaft){
 const p=t=>grip.clone().addScaledVector(shaft,t)
 m.tube(p(-.036),p(-.024),.029,0xf3c9b6,.041,10)
 m.tube(p(-.024),p(.022),.041,0xffdcc9,.042,10)
 m.tube(p(.022),p(.038),.042,0xffdcc9,.026,10)
}
const sectors=10,halfAngle=PI/sectors
// Distance to the edge of the decagonal canopy along a ray.
const rim=(r,angle)=>r*cos(halfAngle)/cos(angle-(2*Math.floor(angle/(2*halfAngle))+1)*halfAngle)
export function cover(grip,a){
 const t=smooth((a-.49)/.51)
 const centre=V(.054,.096,grip.z+1.21)
 const radius=.075+.82*t
 const drop=.74-.325*t
 // Linear interpolation across each panel matches the rendered triangles.
 const height=r=>{
  const [a,b]=r<.45?[0,.45]:r<.78?[.45,.78]:[.78,1]
  return centre.z-drop*(.32*r+.68*((a+b)*r-a*b))
 }
 return {centre,radius,height}
}
const up=V(0,0,1)
export const foldedLength=.955
export function buildUmbrella(m,grip,amount,side=-1,yaw=north,carry=null){
 // Swing the closed umbrella out to the side. First straighten
 // the ribs, then spread them, so the canopy clears the horns as it opens.
 const swing=smooth(amount/.64),open=smooth((amount-.49)/.51)
 const settle=smooth((amount-.45)/.41)
 const tip=cover(grip,amount),R=tip.radius
 const low=smooth((.95-grip.z)/.56),high=smooth((grip.z-1.36)/.54)
 const angle=(-133-33*low)*PI/180
 const folded=V(side*(.21+.38*low+.72*high),sin(angle),cos(angle)).normalize()
 if(carry){
  folded.lerp(carry.direction,carry.reach).normalize()
 }
 if(swing){
  folded.lerp(V(side*.14,.98,.16),swing)
  folded.x+=side*.54*sin(PI*swing)
  folded.normalize()
 }
 const shaft=stageVector(folded,yaw)
 const o=grip.clone().addScaledVector(shaft,foldedLength-.065+.21*swing).lerp(tip.centre,settle)
 shaft.copy(o).sub(grip).normalize()
 const axis=shaft.clone().lerp(up,smooth((amount-.51)/.40)).normalize()
 const rotation=new Quaternion().setFromUnitVectors(up,axis)
 const base=grip.clone().addScaledVector(shaft,-.115)
 m.tube(base,o,.015,0x694836)
 m.tube(base,grip.clone().addScaledVector(shaft,.09),.027,0x965a3a)
 // Curve the crook around the outside of the palm.
 const lateral=stageVector(V(side,0,0),yaw)
 const hook=lateral.addScaledVector(shaft,-shaft.dot(lateral)).normalize()
 let end=base
 for(let i=1;i<=6;i++){
  const a=PI*i/6
  const point=base.clone().addScaledVector(hook,.055*(1-cos(a))).addScaledVector(shaft,-.055*sin(a))
  m.tube(end,point,.022,0x965a3a)
  end=point
 }
 m.tube(end,end.clone().addScaledVector(shaft,.048),.022,0x965a3a)
 grasp(m,grip,shaft)
 m.tube(o,o.clone().addScaledVector(shaft,.065),.031,0xb46d34,.021)
 // Matte fabric with alternating panels, folded pleats and a fastening strap.
 const colors=[0xf0aa36,0xf5b336,0xffc64c,0xffd560,0xffd664,0xffd560,0xffcb4e,0xf9bc3f,0xf3af34,0xe8a233]
 const at=(k,r)=>{
  const width=R*r+(1-open)*(.017*sin(PI*r)+.009*(k%2)*r)
  return V(width*cos(2*PI*k/sectors),width*sin(2*PI*k/sectors),tip.height(r)-tip.centre.z)
    .applyQuaternion(rotation).add(o)
 }
 for(let i=0;i<sectors;i++){
  const col=colors[i]
  let last=m.pt(o,col),lastR=last
  for(const r of [.45,.78,1]){
   const a=m.pt(at(i,r),col),b=m.pt(at(i+1,r),col)
   m.f.push(last,a,b,last,b,lastR);last=a;lastR=b
  }
 }
 if(amount<.49){
  const mid=along(o,grip,.48)
  m.tube(mid,mid.clone().addScaledVector(shaft,.044),.077,0xd88630,.071,10)
 }
 return {centre:o,radius:R,height:tip.height}
}
const nozzle=1.23
// Water follows a ballistic arc until it touches the upper surface.
// Advance from apex on the descending branch, then bisect the first hit.
export function stream(side,lane,centre,canopy){
 const travel=lane===-1?1.535:1.085
 const slope=.42*lane,top=11.38-.59*Math.abs(lane)
 const point=t=>V(centre[0]+side*(nozzle-travel*t),centre[1]+slope*t,.361*(1-t)+.028*t+top*t*(1-t))
 let hit=1
 if(canopy){
  const {centre:o,radius:R,height}=canopy
  const ratio=p=>hypot(p.x-o.x,p.y-o.y)/rim(R,Math.atan2(p.y-o.y,p.x-o.x))
  // Extend the rim horizontally for the root search. A jet entering the
  // footprint below the rim must not register a hit on a vertical side.
  const gap=t=>{
   const p=point(t)
   return p.z-height(min(1,ratio(p)))
  }
  let a=.5,b=1
  for(let j=0;j<16;j++){
   const mid=(a+b)/2
   if(gap(mid)>0)a=mid
   else b=mid
  }
  if(ratio(point(b))<=1)hit=b
 }
 return {hit,point}
}
// Approximate the crown and the two raised hands with a single curved
// surface. It flattens and rises as the palms meet above the head.
export function flinchCover(t){
 const guard=smooth((t-.19)/.08)
 const centre=V(0,0,1.895+.11*guard)
 const radius=.18
 const height=r=>centre.z+(.18-.06*guard)*Math.sqrt(1-r*r)
 return {centre,radius,height}
}
function splash(m,p,s,t){
 // A short bright rebound and a longer trail to each side of the face.
 for(let i=0;i<4;i++){
  const k=(t*2.28+i/4)%1
  const outward=s*(.31+.071*i)*k
  const z=p.z+(.57+.109*i)*k-1.28*k*k
  m.drop(V(p.x+outward,p.y-.33*k+.13*i*k,z),.046-.019*k,i%2===0?foam:water)
 }
 const k=(t*1.2)%1
 m.drop(V(p.x+s*(.17+.28*k),p.y-k*.29,p.z-1.99*k*k),.034,highlight)
}
export function weather(pos,time,grip=null,amount=0,wet=null,source=sprayAt,side=-1,yaw=north){
 const m=new Batch(),centre=[source[0]-pos[0],source[1]-pos[1]]
 const canopy=grip?buildUmbrella(m,grip,amount,side,yaw):null
 // The front spray reaches Cheongsol while she is turning to speak.
 // Static water has centre [0,0] and never needs a body collider.
 const exposed=!canopy&&centre[1]>.23&&centre[1]<.55
 const surface=canopy||(exposed?flinchCover(wet??0):null)
 for(const s of [-1,1])for(const lane of [-1,0,1]){
  const {point,hit}=stream(s,lane,centre,surface)
  const t0=time*.91+lane*.27+s*.19+9
  // Thicker near each nozzle, then break up into droplets.
  let a=point(0)
  for(let i=1;i<=24;i++){
   const u=hit*i/24,b=point(u)
   if(lane===0||u<.39||(exposed&&hit<1))m.tube(a,b,lane===0?.013:.009,lane===0?water:highlight,.011,4)
   a=b
  }
  for(let k=0;k<16;k++){
   const f=(t0+k/16)%1
   if(f<hit)m.drop(point(f),.023+.011*(k%2),k%3===0?foam:water)
  }
  const contact=point(hit)
  if(hit<1&&exposed){
   splash(m,contact,s,t0)
  }else if(hit<1){
   const {centre:o,radius:R,height}=canopy
   const angle=Math.atan2(contact.y-o.y,contact.x-o.x)
   const radius=rim(R,angle),at=hypot(contact.x-o.x,contact.y-o.y)/radius
   const phase=(t0*2)%1,r=at+(1-at)*phase
   m.drop(V(o.x+r*radius*cos(angle),o.y+r*radius*sin(angle),height(r)+.035+.06*sin(PI*phase)),.041,foam)
   const q=(t0*1.4)%1
   m.drop(V(o.x+(radius+q*.23)*cos(angle),o.y+(radius+q*.23)*sin(angle),height(1)-2.12*q*q),.029,highlight)
  }else{
   const k=(2.8*t0)%1
   m.drop(V(contact.x+.134*k*s,contact.y+.16*k*lane,.04+.155*sin(PI*k)),.037,highlight)
  }
 }
 return m
}
