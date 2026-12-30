// In-place locomotion. The stance foot rolls about a fixed heel or toe.
// Solve both knees in world coordinates, then key the rig in local space.
import { AnimationClip, Vector3, Quaternion, Euler, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three'

const {sin,cos,PI,sqrt,min,max}=Math, tau=2*PI, deg=PI/180
const V=(x,y,z)=>new Vector3(x,y,z)
const rot=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x*deg,y*deg,z*deg,'YXZ'))
const local=(parent,world)=>parent.clone().invert().multiply(world)
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

export const gaits={
  Walk:{frames:64,stride:880,plant:.61,reach:220,width:46,heel:13,toe:49,flat:.13,push:.456},
  Run: {frames:40,stride:1480,plant:.325,reach:165,width:36,heel:6,toe:50,flat:.08,push:.155}
}

// Cubic Hermite guide. Tangents are derivatives with respect to cycle phase.
function arc(phase,keys){
  for(let j=1;j<keys.length;j++){
    const [u,a,m=0]=keys[j-1],[v,b,n=0]=keys[j]
    if(phase>v)continue
    const t=(phase-u)/(v-u)
    return a+(b-a)*ease(t)+(v-u)*t*(1-t)*(m*(1-t)-n*t)
  }
  return keys[keys.length-1][1]
}
function stance(t,g){
  const u=max(0,(t-g.push)/(g.plant-g.push))
  const pitch=g.toe*u*u*(1.65-.65*u)-g.heel*ease(1-t/g.flat)
  const angle=pitch*deg,pivot=pitch<0?-30:91
  return {pitch,y:64*cos(angle)+pivot*sin(angle),
    z:g.reach-g.stride*t+pivot*(1-cos(angle))+64*sin(angle)}
}
function ankle(phase,s,g,running){
  const t=(phase+(s===1?0:.5))%1
  let y,z,pitch
  if(t<=g.plant)({y,z,pitch}=stance(t,g))
  else {
    const a=stance(g.plant,g),b=stance(0,g)
    const rate=1.35*g.toe/(g.plant-g.push)
    z=arc(t,[[g.plant,a.z,-g.stride+rate*deg*a.y],
      ...running?[[.405,-278],[.58,-210,1110],[.74,47,1600],[.89,248]]:
                 [[.637,-241],[.80,-3,2550],[.957,226]],
      [1,b.z,-g.stride]])
    y=arc(t,[[g.plant,a.y,rate*deg*(91*cos(g.toe*deg)-64*sin(g.toe*deg))],
      ...running?[[.435,213,1150],[.555,304],[.688,245,-770],[.83,159,-536],[.946,98,-620]]:
                 [[.703,152],[.835,85],[.927,93]],
      [1,b.y]])
    pitch=arc(t,[[g.plant,a.pitch,rate],
      ...running?[[.478,84],[.623,66,-239],[.76,21,-317],[.935,-9]]:
                 [[.657,59],[.785,21,-456],[.914,-15]],
      [1,b.pitch]])
  }
  return {point:V(s*g.width,y,z),rotation:rot(pitch)}
}

function pose(t,g,bones,unit){
  const running=g===gaits.Run, a=t*tau
  const values={}
  const key=(name,q)=>{values[name+'.quaternion']=q.toArray()}
  const hips=rot(0,-(running?7:5)*cos(a+(running ? .65 : .2)),(running?2:2.7)*sin(a+.36))
  const swing=cos(a+(running ? .74 : .13))
  const rib=rot(running?10+1.3*cos(2*a):2+cos(2*a)*.54,
    (running?8:5)*swing,-(running?2.3:1.8)*sin(a+.7))
  const spine=hips.clone().slerp(rib,.55)
  const head=rot(running?2:0,1.25*swing,-.45*sin(a+.7))
  const neck=rib.clone().slerp(head,.62)
  key('Hips',hips)
  key('Spine',local(hips,spine))
  key('Chest',local(spine,rib))
  key('Neck',local(rib,neck))
  key('Head',local(neck,head))

  const pelvis=V((running?7:15)*sin(a+.16),running?574-34*sin(2*a):600-16*cos(2*a-.36),0)
  const legs=[]
  for(const s of [1,-1]){
    const side=s===1?'L':'R'
    const hipOffset=bones['Thigh'+side].position.clone().divideScalar(unit).applyQuaternion(hips)
    const top=bones['Shin'+side].position.clone().divideScalar(unit)
    const low=bones['Foot'+side].position.clone().divideScalar(unit)
    const A=top.length(),B=low.length()
    const end=ankle(t,s,g,running)
    // Leave a small bend at full extension to avoid snapping the knee.
    const radius=A+B-2
    const dx=end.point.x-pelvis.x-hipOffset.x,dz=end.point.z-hipOffset.z
    const limit=end.point.y+sqrt(max(0,radius*radius-dx*dx-dz*dz))-hipOffset.y
    const d=max(0,6-Math.abs(pelvis.y-limit))
    pelvis.y=min(pelvis.y,limit)-d*d/24
    legs.push({s,side,hipOffset,top,low,A,B,end})
  }
  values['Hips.position']=pelvis.clone().multiplyScalar(unit).toArray()
  for(const {s,side,hipOffset,top,low,A,B,end} of legs){
    const axis=end.point.clone().sub(pelvis).sub(hipOffset)
    const length=axis.length()
    axis.normalize()
    const pole=V(s*.052,0,1)
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const along=(A*A-B*B+length*length)/(2*length)
    const knee=axis.clone().multiplyScalar(along).addScaledVector(pole,sqrt(max(0,A*A-along*along)))
    const calf=axis.multiplyScalar(length).sub(knee).normalize()
    const thighQ=new Quaternion().setFromUnitVectors(top.normalize(),knee.normalize())
    const kneeQ=new Quaternion().setFromUnitVectors(low.normalize(),calf.applyQuaternion(thighQ.clone().invert()))
    key('Thigh'+side,local(hips,thighQ))
    key('Shin'+side,kneeQ)
    key('Foot'+side,local(thighQ.multiply(kneeQ),end.rotation))

    const wave=s*swing
    const shoulder=running?5+31*wave:3+17*wave
    const bend=running?65-13*wave:14-6*wave
    const upper=rot(shoulder,0,(running?13:7)*s)
    const fore=rot(shoulder-bend,0,running ? 0 : -2*s)
    key('UpperArm'+side,upper)
    key('Forearm'+side,local(upper,fore))
    key('Hand'+side,rot(3+2*wave,0,-s*3))
  }
  return values
}

export function createClips(model){
  const bones={}
  model.traverse(b=>{if(b.isBone)bones[b.name]=b})
  const unit=bones.Hips.position.y/625
  return Object.entries(gaits).map(([name,g])=>{
    const frames=Array.from({length:g.frames},(_,i)=>pose(i/g.frames,g,bones,unit))
    frames.push(frames[0])
    const times=frames.map((_,i)=>i/60)
    const tracks=Object.keys(frames[0]).map(k=>{
      const Track=k.endsWith('.position')?VectorKeyframeTrack:QuaternionKeyframeTrack
      return new Track(k,times,frames.flatMap(p=>p[k]))
    })
    return new AnimationClip(name,g.frames/60,tracks)
  })
}
