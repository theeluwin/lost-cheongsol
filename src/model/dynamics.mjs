// Position-based dynamics for a wide lock. Simulate three connected guides
// in world space. A pinned row and seven moving rows skin the whole shell.
// Distances and accelerations below use model units, not metres.
import {AnimationMixer,Vector3,Matrix4,VectorKeyframeTrack} from 'three'
import {gaits} from './motion.mjs'
import {outline} from './long-hair.mjs'

export const hairRows=[975,934,893,852,811,770,729,688]
export const hairName=(i,s)=>i?'Flow'+i+['R','C','L'][s+1]:'Head'
const sides=[-1,0,1]
const V=(...values)=>new Vector3(...values)
export function hairOffset(i,s){
  const y=hairRows[i],{width,back,edge}=outline(y)
  return V(width*s,y,s?edge+1:back+5)
}
const dt=1/120,clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const temp=V(),delta=V()
function link(a,b,strength){
  const length=a.rest.distanceTo(b.rest)
  const share=a.mass/(a.mass+b.mass)
  return ()=>{
    delta.subVectors(b.point,a.point)
    const d=delta.length()
    delta.multiplyScalar(strength*(1-length/Math.max(.001,d)))
    a.point.addScaledVector(delta,share)
    b.point.addScaledVector(delta,share-1)
  }
}

// Push each outer guide behind the arm through its entire thickness.
// Projecting onto the back of the capsule avoids the side popping over
// the elbow when the forearm swings behind the torso.
function sleeve(p,a,b,radius){
  const dy=b.y-a.y, dz=b.z-a.z
  const length=Math.hypot(dy,dz)
  const t=Math.abs(dy)<1e-5 ? (dz<0?1:0) :
    clamp((p.y-a.y-Math.sign(dy)*radius*dz/length)/dy,0,1)
  const sideGap=Math.max(0,Math.abs(a.x+t*(b.x-a.x))-Math.abs(p.x))
  const vertical=p.y-a.y-t*dy
  const rr=radius*radius-sideGap*sideGap-vertical*vertical
  if(rr>0)p.z=Math.min(p.z,a.z+t*dz-Math.sqrt(rr))
}
export function createHairSolver(model,unit){
  const skin=model.getObjectByName('BodyMesh').skeleton
  const bones=Object.fromEntries(skin.bones.map((bone,i)=>[bone.name,{bone,inv:skin.boneInverses[i]}]))
  const inverseHead=new Matrix4(),matrix=new Matrix4()
  const skinPoint=(name,point,out)=>{
    const {bone,inv}=bones[name]
    matrix.multiplyMatrices(bone.matrixWorld,inv)
    return out.copy(point).multiplyScalar(unit).applyMatrix4(matrix).divideScalar(unit)
  }
  const guides=hairRows.map((y,i)=>sides.map(s=>({
    rest:hairOffset(i,s),point:V(),old:V(),goal:V(),mass:i===0?0:i===1?.24:1,
    i,s,y,t:i/(hairRows.length-1),name:hairName(i,s)
  })))
  const nodes=guides.flat(),constraints=[]
  for(let i=1;i<guides.length;i++)for(let j=0;j<3;j++){
    const n=guides[i][j]
    constraints.push(link(guides[i-1][j],n,.96))
    if(i>1)constraints.push(link(guides[i-2][j],n,.24))
    if(j)constraints.push(link(guides[i][j-1],n,.86))
    const shear=.0006+.062*(1-n.t)**7
    if(j!==1)constraints.push(link(guides[i-1][1],n,shear),link(guides[i-1][j],guides[i][1],shear))
  }
  const arms=['R','L'].map(tag=>['UpperArm','Forearm','Hand'].map(k=>({
    bone:bones[k+tag].bone,p:V()
  })))
  let ready=false
  function step(speed){
    model.updateMatrixWorld(true)
    inverseHead.copy(bones.Head.bone.matrixWorld).invert()
    for(const arm of arms)for(const {bone,p} of arm)p.setFromMatrixPosition(bone.matrixWorld).divideScalar(unit)
    for(const n of nodes){
      const {point,old,rest,goal,i,t}=n
      // Rest curves follow the jacket only as a guide and as a unilateral
      // contact boundary. The points themselves keep their world velocities.
      skinPoint(['Head','Head','Chest','Chest','Chest','Spine','Spine','Spine'][i],rest,goal)
      if(i===1) goal.lerp(skinPoint('Chest',rest,temp),.48)
      if(i===5) goal.lerp(skinPoint('Chest',rest,temp),.50)
      if(i===7) goal.lerp(skinPoint('Hips',rest,temp),.54)
      if(!ready || i===0){point.copy(goal);old.copy(point);continue}
      delta.subVectors(point,old).multiplyScalar(Math.exp(-(15-7*t)*dt))
      old.copy(point)
      point.add(delta)
      // Elastic recovery is strongest near the head. Quadratic air drag
      // uses the translation speed of the otherwise in-place gait.
      const stiffness=70+930*(1-t)**3
      temp.subVectors(goal,point)
      temp.x*=.20
      temp.z*=1.45
      point.addScaledVector(temp,stiffness*dt*dt)
      point.y-=9.81/unit*dt*dt
      point.z-=speed*speed*360*(.19+.81*t*t)*dt*dt
    }
    ready=true
    for(let iter=0;iter<7;iter++){
      for(const solve of constraints)solve()
      // Resist sharp creases without making the three guides move as a block.
      for(let i=1;i<guides.length-1;i++)for(let j=0;j<3;j++){
        const prev=guides[i-1][j],cur=guides[i][j],next=guides[i+1][j]
        temp.addVectors(prev.point,next.point).sub(prev.rest).sub(next.rest)
        temp.multiplyScalar(.5).add(cur.rest)
        cur.point.lerp(temp,.10)
      }
      for(const {point:p,goal:g,i,s,t} of nodes){
        if(!i)continue
        const room=4+29*t*t
        p.x=clamp(p.x,g.x-room,g.x+room)
        // The hair lining rests just outside the back. Allow motion away
        // from the body and constrain only the inward normal component.
        p.z=Math.min(p.z,g.z+3+12*t-.18*Math.abs(p.x-g.x))
        if(s){
          const [{p:a},{p:b},{p:c}]=arms[s===1?1:0]
          sleeve(p,a,b,41)
          sleeve(p,b,c,40)
        }
      }
    }
  }
  function capture(){
    for(const {point,name,i} of nodes){
      if(i)bones[name].bone.position.copy(point).multiplyScalar(unit).applyMatrix4(inverseHead)
    }
  }
  return {step,capture,nodes:nodes.filter(n=>n.i).map(n=>bones[n.name].bone)}
}

// Pre-roll a periodic gait. Baking the solved positions at 60 Hz makes frame
// stepping, slow motion, and an exported glTF agree, including at the seam.
export function bakeHair(model,clip,unit){
  const mixer=new AnimationMixer(model),sim=createHairSolver(model,unit)
  const original=sim.nodes.map(b=>b.position.clone())
  const frames=Math.round(clip.duration*60),steps=2*frames
  const speed=(gaits[clip.name]?.stride??0)*unit/clip.duration
  const values=sim.nodes.map(()=>[])
  mixer.clipAction(clip).play()
  for(let n=-4*steps;n<steps;n++){
    mixer.setTime(((n+4*steps)%steps)*dt)
    sim.step(speed)
    if(n>=0 && n%2===0){
      sim.capture()
      sim.nodes.forEach((b,k)=>values[k].push(...b.position.toArray()))
    }
  }
  mixer.stopAllAction()
  const times=Array.from({length:frames+1},(_,i)=>i/60)
  sim.nodes.forEach((b,i)=>{
    b.position.copy(original[i])
    // Symmetric filtering on the closed loop removes contact chatter
    // without shifting the animation relative to the feet.
    let track=values[i]
    for(let pass=0;pass<5;pass++){
      const n=track.length
      track=track.map((x,j)=>(track[(j+n-3)%n]+2*x+track[(j+3)%n])*.25)
    }
    track.push(...track.slice(0,3))
    clip.tracks.push(new VectorKeyframeTrack(b.name+'.position',times,track))
  })
  model.updateMatrixWorld(true)
}
