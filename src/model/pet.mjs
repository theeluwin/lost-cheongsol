// Crouch with both feet planted, then give the cat two strokes.
// All offsets are in the original Y-up rig coordinates.
import {Euler,Quaternion,Vector3} from 'three'
import {METRES} from './rig.mjs'
import {hairName,hairRows} from './dynamics.mjs'
const vec=(x,y,z)=>new Vector3(x,y,z)
const rad=Math.PI/180
const rot=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x*rad,y*rad,z*rad,'YXZ'))
const local=(p,q)=>p.clone().invert().multiply(q)
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x)
const windowed=(t,start,end)=>ease((t-start)/(end-start))*ease((1-t-start)/(end-start))

// Solve a two-link chain, using the rest offsets to preserve each link's twist.
function bend(a,b,delta,pole){
 const A=a.length(), B=b.length(),d=delta.length()
 const n=delta.normalize(),u=(A*A-B*B+d*d)/(2*d)
 pole.addScaledVector(n,-n.dot(pole)).normalize()
 const joint=n.clone().multiplyScalar(u).addScaledVector(pole,Math.sqrt(Math.max(0,A*A-u*u)))
 const far=n.multiplyScalar(d).sub(joint)
 return [new Quaternion().setFromUnitVectors(a.normalize(),joint.normalize()),
         new Quaternion().setFromUnitVectors(b.normalize(),far.normalize())]
}

// sign mirrors the near arm and trunk for a left-facing avatar.
const byModel=new WeakMap()
function lookup(model){
 if(!byModel.has(model)){
  const bones=model.getObjectByName('BodyMesh').skeleton.bones
  byModel.set(model,Object.fromEntries(bones.map(b=>[b.name,b])))
 }
 return byModel.get(model)
}
export function pet(model,t,sign=1){
 if(t<=0||t>=1)return ()=>{}
 const map=lookup(model),old=[]
 const set=(name,q)=>{
  const b=map[name];old.push([b.quaternion,b.quaternion.clone()])
  b.quaternion.copy(q)
 }
 const offset=name=>map[name].position.clone().divideScalar(METRES)
 old.push([map.Hips.position,map.Hips.position.clone()])
 const squat=windowed(t,0,.30),lean=windowed(t,0,.27),reach=windowed(t,0,.255)
 // Each 0.22 interval has a low, forward stroke and a raised return.
 const phase=Math.max(0,Math.min(2,(t-.28)/.22))*Math.PI*2
 const stroke=-Math.sin(phase),lift=(1+Math.cos(phase))*.5
 const hip=rot(40*lean), spine=rot(47*lean,8*sign*lean)
 const chest=rot(50*lean,20*sign*lean)
 const head=rot((36+lift*4)*windowed(t,0,.24),5*sign*lean,-5*sign*lean)
 const neck=chest.clone().slerp(head,.65)
 const pelvis=vec(0,625-267*squat,-46*squat)
 map.Hips.position.copy(pelvis).multiplyScalar(METRES)
 set('Hips',hip);set('Spine',local(hip,spine));set('Chest',local(spine,chest))
 set('Neck',local(chest,neck));set('Head',local(neck,head))
 for(const [s,side] of [[1,'L'],[-1,'R']]){
  const ankle=vec(67*s,64,0)
  const delta=ankle.sub(pelvis).sub(offset('Thigh'+side).applyQuaternion(hip))
  const [a,b]=bend(offset('Shin'+side),offset('Foot'+side),delta,vec(s*.18,0,1))
  set('Thigh'+side,local(hip,a));set('Shin'+side,local(a,b));set('Foot'+side,b.clone().invert())
 }
 const side=sign>0?'R':'L',other=sign>0?'L':'R'
 // Aim from the shoulder's final crouched position, blending into that
 // pose on the way down rather than reaching out with a locked elbow.
 const shoulder=vec(-59.23*sign,534.6,157.21)
 const target=vec(-21*sign,412+19*stroke+76*lift,392+41*stroke)
 const [upper,fore]=bend(offset('Forearm'+side),offset('Hand'+side),target.sub(shoulder),vec(-.38*sign,-1,0))
 const arm=new Quaternion().slerp(upper,reach),elbow=new Quaternion().slerp(fore,reach)
 const arc=Math.sin(Math.PI*reach)
 elbow.premultiply(rot(-11*arc))
 set('UpperArm'+side,local(chest,arm));set('Forearm'+side,local(arm,elbow))
 set('Hand'+side,local(elbow,rot(-79*reach)))
 const rest=rot(7*lean,0,-13*lean*sign)
 set('UpperArm'+other,local(chest,rest))
 set('Forearm'+other,local(rest,rot(-28*lean,0,-17*lean*sign)))
 // Let the ends of the hair trail the head as it tilts and settles.
 const sway=lean-windowed(t-.052,0,.27)
 for(let i=1;i<hairRows.length;i++){
  const u=i/(hairRows.length-1)
  for(const s of [-1,0,1]){
   const p=map[hairName(i,s)].position
   old.push([p,p.clone()])
   p.z+=u*u*METRES*(37*sway-9*lean)
  }
 }
 return ()=>{for(const [target,original] of old)target.copy(original)}
}
