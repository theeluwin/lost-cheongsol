// Lower the hips onto the bench, maintaining contact with both planted feet.
// Y is up in the rig and +Z faces the path.
import {Vector3,Quaternion,Euler} from 'three'
import {METRES} from './rig.mjs'
import {hairRows,hairName} from './dynamics.mjs'
const V=(...a)=>new Vector3(...a)
const rad=Math.PI/180
const rot=(pitch,yaw=0,roll=0)=>new Quaternion().setFromEuler(new Euler(pitch*rad,yaw*rad,roll*rad,'YXZ'))
const local=(parent,world)=>parent.clone().invert().multiply(world)
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const aim=(from,to)=>new Quaternion().setFromUnitVectors(from.clone().normalize(),to.normalize())

export function sit(model,t,sleep=0){
  const bones=model.getObjectByName('BodyMesh').skeleton.bones
  const b=Object.fromEntries(bones.map(j=>[j.name,j]))
  const saved=[]
  function set(field,value){
    saved.push([field,field.clone()])
    field.copy(value)
  }
  const pose=(name,q)=>set(b[name].quaternion,q)
  const drop=ease(t/.84),back=ease((t-.04)/.82),rest=ease((t-.50)/.5),nap=ease(sleep)
  const lean=ease(t/.43)*(1-rest)
  // Facing south, the pelvis ends 0.58 m behind
  // the ankles. The shorts meet the bench seat at stage Z = 0.524 m.
  const pelvis=V(0,625-308*drop,-319*back)
  set(b.Hips.position,pelvis.clone().multiplyScalar(METRES))
  const spine=rot(18*lean+2*rest+6*nap)
  const chest=rot(32*lean+3*rest+11*nap)
  const head=rot(19*lean-7*rest+36*nap,12*rest-11*nap,-2*rest+13*nap)
  const neck=chest.clone().slerp(head,.55)
  pose('Spine',spine)
  pose('Chest',local(spine,chest))
  pose('Neck',local(chest,neck))
  pose('Head',local(neck,head))

  // Keep the tips hanging under gravity even as the head nods.
  const pivot=V(0,20,-62).multiplyScalar(METRES)
  const correction=local(head,rot(12*lean-4*rest+5*nap))
  for(let i=1;i<hairRows.length;i++){
    const q=new Quaternion().slerp(correction,ease(i/3))
    for(const s of [-1,0,1]){
      const guide=b[hairName(i,s)]
      set(guide.position,guide.position.clone().sub(pivot).applyQuaternion(q).add(pivot))
    }
  }

  for(const s of [-1,1]){
    const side=s<0?'R':'L'
    // Solve a sagittal knee bend from the hip to the stationary ankle.
    const shin=b['Shin'+side],foot=b['Foot'+side]
    const top=shin.position.clone().divideScalar(METRES)
    const axis=top.clone().addScaledVector(foot.position,1/METRES)
    const pole=top.clone().addScaledVector(axis,-top.dot(axis)/axis.lengthSq())
    axis.y+=625-pelvis.y
    axis.z-=pelvis.z
    const A=top.length(),B=foot.position.length()/METRES,d=axis.length()
    axis.normalize()
    pole.addScaledVector(axis,-pole.dot(axis))
    // The rest shin angles slightly outward. Blend the pole towards
    // forward before the lower leg begins to fold.
    const forward=V(0,0,1).addScaledVector(axis,-axis.z).normalize()
    pole.normalize().lerp(forward,ease(t/.10)).normalize()
    const along=(A*A-B*B+d*d)/(2*d)
    const knee=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,A*A-along*along)))
    const thigh=aim(shin.position,knee.clone())
    const calf=aim(foot.position,axis.multiplyScalar(d).sub(knee))
    pose('Thigh'+side,thigh)
    pose(shin.name,local(thigh,calf))
    pose(foot.name,calf.invert())

    // Bring the hands forward before the knees rise, then rest them on the lap.
    const reach=ease(t/.62)
    const upper=rot(-31*lean-(12+s)*rest,0,6*s*lean)
    const fore=aim(b['Hand'+side].position,V(-.35*s,-.22+.017*s,.92))
    const wrist=aim(V(s*6,-61,2),V(-.16*s,-.175,.97))
    pose('UpperArm'+side,local(chest,upper))
    pose('Forearm'+side,new Quaternion().slerp(local(upper,fore),reach))
    pose('Hand'+side,new Quaternion().slerp(local(fore,wrist),reach))
  }

  return ()=>{for(const [field,value] of saved)field.copy(value)}
}
