// All wearable and handheld meshes share the character's depth buffer.
import {Euler,Quaternion,Vector3} from 'three'
import {METRES} from './model/rig.mjs'
import {foldedLength,Batch,stageVector,unit,palm,grasp,raise,buildUmbrella,weather} from './rain.mjs'
const {PI,cos,sin}=Math
const V=(...v)=>new Vector3(...v)
const rigToMap=unit/METRES
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const turn=(x,y,z)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))

// Precompute the rigid headband in head-local coordinates. The arch sits
// behind the horns and the two foam cushions follow the actual ear positions.
function headphones(){
 const m=new Batch()
 const band=(k,r)=>V(r*sin(PI*k/16),68+(r+2)*cos(PI*k/16),-20+18*Math.abs(k/8)**3)
 for(let i=-8;i<8;i++){
  const pad=i>=-6&&i<6
  const outer=pad?118:110,inner=pad?98:100
  const edge=k=>[band(k,inner),band(k,outer),band(k,outer),band(k,inner)]
    .map((p,j)=>{p.z+=(j<2?-1:1)*(pad?17:12);return p})
  const left=edge(i),right=edge(i+1)
  const colors=pad?[0x745990,0xac8cd5,0x8d70b4,0x574d76]:[0x574d76,0x745990,0x574d76,0x433f62]
  for(let j=0;j<4;j++){
   const next=(j+1)%4,c=colors[j]
   const a=m.pt(left[j],c),b=m.pt(right[j],c),d=m.pt(left[next],c),e=m.pt(right[next],c)
   m.f.push(a,b,d,b,d,e)
  }
 }
 for(const s of [-1,1]){
  const ear=x=>V(x*s,38,4)
  m.tube(ear(104).setY(76),ear(104),10,0x574d76)
  m.tube(ear(85),ear(104),41,0x403b5c,44,14)
  m.tube(ear(104),ear(113),44,0x51476f,42,14)
  m.tube(ear(113),ear(128),40,0x8d70b4,38,14)
  m.tube(ear(128),ear(134),38,0xb589d5,32,14)
  m.tube(ear(134),ear(136),22,0xd3b5e9,21,14)
 }
 return m
}
const headset=headphones()
// Meshes in bone-local coordinates follow the original foot roll and stride.
function sneaker(sign){
 const m=new Batch(),n=14
 const rows=[[-64,32,65,30],[-51,33,67,30],[-45,32,67,30],[-31,31,61,27],[-15,28,43,16],[6,24,24,0],[12,20,21,-1]]
 for(const [i,[h,rx,rz,z]] of rows.entries()){
  for(let k=0;k<n;k++){
   const a=2*PI*k/n,b=z+rz*cos(a)
   const color=i===0?0x3b5773:i===1?0xfff4d3:i===6?0x8b4349:cos(a)>.65&&i<4?0xffbd58:k>n/2?0xd55554:0xf17c60
   m.pt(V(rx*sin(a)+sign*.109*b,h,b),color)
   if(i){
    const j=n*i+k,l=n*i+(k+1)%n
    m.f.push(j-n,j,l,j-n,l,l-n)
   }
  }
 }
 for(let k=1;k<n-1;k++)m.f.push(0,k,k+1)
 for(const [h,z] of [[-8,52],[-17,64],[-24,77]])m.tube(V(-17+sign*.109*z,h,z),V(17+sign*.109*z,h,z),4,0xfff3ce)
 return m
}
const left=sneaker(1),right=sneaker(-1),band=new Batch()
band.tube(V(0,0,0),V(0,24,0),26,0x37b6a7,26,12)
band.tube(V(0,10,0),V(0,16,0),27,0xffce62,27,12)
function wear(model,m,yaw,mesh,bone){
 const head=model.getObjectByName(bone)
 head.updateWorldMatrix(true,false)
 const o=mesh.out,p=V(),q=V(),start=m.out.length/6
 for(let i=0;i<o.length;i+=6){
  p.fromArray(o,i).multiplyScalar(METRES).applyMatrix4(head.matrixWorld).multiplyScalar(rigToMap)
  stageVector(p,yaw,q)
  m.out.push(q.x,q.y,q.z,o[i+3],o[i+4],o[i+5])
 }
 for(const i of mesh.f)m.f.push(start+i)
}

// Keep the wireless mic by the chest. Preserve part of the arm swing while
// running, then let the hand lift naturally during the celebratory hop.
function microphone(model,m,yaw,amplitude,action,progress){
 const upper=model.getObjectByName('UpperArmR'),fore=model.getObjectByName('ForearmR')
 const a=upper.quaternion.clone(),b=fore.quaternion.clone()
 const lift=action==='hop'?smooth(progress/.31)*smooth((1-progress)/.33):0
 const bend=1-lift-.35*amplitude
 upper.quaternion.slerp(turn(-.23,0,-.045),bend)
 fore.quaternion.slerp(turn(-1.68,.16,.075),bend)
 const grip=palm(model,-1,yaw)
 const shaft=stageVector(V(-.15,1,.32).normalize(),yaw)
 const p=t=>grip.clone().addScaledVector(shaft,t)
 const band=(a,b,r,c,end=r)=>m.tube(p(a),p(b),r,c,end,12)
 band(-.137,-.11,.025,0x282e47)
 band(-.11,.092,.025,0x474865,.036)
 grasp(m,grip,shaft)
 band(.092,.12,.046,0xf6bd4c)
 band(.12,.153,.049,0xca5379,.077)
 band(.153,.19,.077,0xd36483,.087)
 band(.19,.209,.09,0x923d62)
 band(.209,.245,.087,0xe87594,.074)
 band(.245,.272,.074,0xf18aa4,.046)
 band(.272,.282,.046,0xf391ab,.014)
 return ()=>{upper.quaternion.copy(a);fore.quaternion.copy(b)}
}

// Keep the crook to the outside of her cheek as she raises her fist.
function cheer(model,side,t){
 const amount=smooth((t-.16)/.15)*smooth((.73-t)/.19)
 if(!amount)return null
 const fore=model.getObjectByName(side===1?'ForearmL':'ForearmR')
 const old=fore.quaternion.clone(),parent=fore.parent.getWorldQuaternion(new Quaternion())
 const foreWorld=parent.clone().multiply(old)
 fore.quaternion.copy(parent.invert().multiply(turn(0,0,-.56*side*amount)).multiply(foreWorld))
 return {restore(){fore.quaternion.copy(old)}}
}

// The end of the umbrella stays beside the shoe, forward of the seat slats.
// Solve a two-link arm to the handle rather than changing the umbrella length.

function atBench(model,side,action,t){
 const suffix=side===1?'L':'R',bone=name=>model.getObjectByName(name+suffix)
 const upper=bone('UpperArm'),fore=bone('Forearm'),hand=bone('Hand')
 const a=upper.quaternion.clone(),b=fore.quaternion.clone(),c=hand.quaternion.clone()
 const ready=action==='park'?smooth(t):1
 const back=action==='park'?0:action==='sit'?smooth((t-.24)/.64):1
 const tip=V(.48*side,.025,.085)
 const target=V((.309+.046*back)*side,tip.y,.04-.163*back)
 target.y=tip.y+Math.sqrt(foldedLength**2-tip.distanceToSquared(target))
 const start=upper.getWorldPosition(V()).multiplyScalar(rigToMap)
 const axis=target.clone().sub(start)
 const u=fore.position.clone().multiplyScalar(rigToMap)
 const l=hand.position.clone().multiplyScalar(rigToMap).add(V(4*side,-33,0).multiplyScalar(unit))
 // Round the reach limit over the last 16 mm so the elbow never snaps.
 const limit=u.length()+l.length(),slack=limit-axis.length()
 const d=limit-(slack<-.016?0:slack>.016?slack:(slack+.016)**2/.064)
 axis.normalize()
 const e=V(.21*side,-axis.z,axis.y)
 e.addScaledVector(axis,-e.dot(axis)).normalize()
 const along=(u.lengthSq()-l.lengthSq()+d*d)/(2*d)
 const elbow=e.multiplyScalar(Math.sqrt(Math.max(0,u.lengthSq()-along*along))).addScaledVector(axis,along)
 const q1=new Quaternion().setFromUnitVectors(u.normalize(),elbow.clone().normalize())
 const q2=new Quaternion().setFromUnitVectors(l.normalize(),axis.multiplyScalar(d).sub(elbow).normalize())
 const parent=upper.parent.getWorldQuaternion(new Quaternion())
 upper.quaternion.slerp(parent.invert().multiply(q1),ready)
 fore.quaternion.slerp(q1.invert().multiply(q2),ready)
 hand.quaternion.slerp(new Quaternion(),ready)
 return {reach:ready,direction:tip.sub(target).normalize(),
  restore(){upper.quaternion.copy(a);fore.quaternion.copy(b);hand.quaternion.copy(c)}}
}
function carryLow(model,side,action,t){
 if(action==='park'||action==='sit'||action==='sleep')return atBench(model,side,action,t)
 const reach=action==='pet'?smooth(t/.27)*smooth((1-t)/.27):0
 if(!reach)return null
 const suffix=side===1?'L':'R'
 const upper=model.getObjectByName('UpperArm'+suffix)
 const fore=model.getObjectByName('Forearm'+suffix)
 const a=upper.quaternion.clone(),b=fore.quaternion.clone()
 const world=upper.parent.getWorldQuaternion(new Quaternion())
 const shoulder=turn(.34,0,.16*side),elbow=turn(.37,0,.05*side)
 upper.quaternion.slerp(world.invert().multiply(shoulder),reach)
 fore.quaternion.slerp(shoulder.invert().multiply(elbow),reach)
 return {reach,direction:V(-side*.04,-.34,-.94),restore(){upper.quaternion.copy(a);fore.quaternion.copy(b)}}
}
export function outfit(model,items,side,{pos,time,yaw,cover,gait,amplitude=gait?1:0,action,progress,source}){
 const carry=items.has('umbrella')
  ?action==='hop'?cheer(model,side,progress):carryLow(model,side,action,progress)
  :null
 const hand=cover>0?raise(model,cover,side,yaw):null
 const grip=hand?.grip??(items.has('umbrella')?palm(model,side,yaw):null)
 const props=source?weather(pos,time,hand?.grip,cover,action==='wet'?progress:null,source,side,yaw):new Batch()
 if(grip&&(!source||!hand))buildUmbrella(props,grip,cover,side,yaw,carry?.reach?carry:null)
 if(items.has('phones'))wear(model,props,yaw,headset,'Head')
 if(items.has('shoes')){
  wear(model,props,yaw,left,'FootL')
  wear(model,props,yaw,right,'FootR')
 }
 if(items.has('band'))wear(model,props,yaw,band,'HandL')
 const release=items.has('mic')?microphone(model,props,yaw,amplitude,action,progress):null
 return {props,restore(){release?.();hand?.restore();carry?.restore()}}
}
