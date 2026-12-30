// One small celebratory hop. Times are fractions of a 1.12 second clip.
import {Euler,Quaternion,Vector3} from 'three'
import {METRES} from './rig.mjs'
import {hairName,hairRows} from './dynamics.mjs'

const V=(...a)=>new Vector3(...a)
const rad=Math.PI/180
const rot=(x,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x*rad,y*rad,z*rad,'YXZ'))
const local=(parent,world)=>parent.clone().invert().multiply(world)
const aim=(a,b)=>new Quaternion().setFromUnitVectors(a.clone().normalize(),b.normalize())
function ease(t,a,b){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
}

const up=.24,down=.55
const height=9.81*(1.12*(down-up))**2/(8*METRES)
const speed=4*height/(down-up)
function rise(t){
 // Constant acceleration in flight. Match the takeoff/landing velocity
 // on the ground so the compression flows smoothly into the lift.
 if(t>=up&&t<=down)return 18+4*height*(t-up)*(down-t)/(down-up)**2
 const first=t<up,contact=first?up:down,bend=first?.14:.63
 const low=first?-70:-52
 const a=(t-bend)/(contact-bend)
 if(a<0)return low*ease(t,first?0:.85,bend)
 return low+(18-low)*a*a*(3-2*a)+speed*Math.abs(contact-bend)*a*a*(a-1)
}

// Happy closed eyes, keeping the two original ovals on the face surface.
function squint(mesh,w){
 if(!w)return ()=>{}
 const {first,vertices}=mesh.userData.ranges.find(r=>r.name==='Eyes')
 const pos=mesh.geometry.attributes.position
 const p=pos.array.subarray(3*first,3*(first+vertices)),old=p.slice()
 const front=(x,y)=>75*Math.sqrt(1-(x/76)**2-((y-1019)/80)**2)
 for(let k=0;k<p.length;k+=3){
  const x=p[k]/METRES,y=p[k+1]/METRES
  const u=(Math.abs(x)-29)/6.25
  const X=x+Math.sign(x)*u*6*w
  const Y=y+w*(1009-8*u*u+.33*(y-1007)-y)
  p[k]=X*METRES;p[k+1]=Y*METRES;p[k+2]+=(front(X,Y)-front(x,y))*METRES
 }
 pos.needsUpdate=true
 return ()=>{p.set(old);pos.needsUpdate=true}
}

export function hop(model,t){
 if(t<=0||t>=1)return ()=>{}
 const mesh=model.getObjectByName('BodyMesh')
 const b=Object.fromEntries(mesh.skeleton.bones.map(j=>[j.name,j]))
 const saved=[]
 function set(field,value){
  saved.push([field,field.clone()])
  field.copy(value)
 }
 const pose=(name,q)=>set(b[name].quaternion,q)
 const pulse=(a,b,c,d)=>ease(t,a,b)*ease(t,d,c)
 const y=rise(t),air=Math.max(0,y-18)
 const kick=pulse(up,.395,.406,down)
 const bend=pulse(0,.14,.14,up)+.8*pulse(down,.63,.63,.85)
 const lift=pulse(.135,.315,.455,.64)
 const joy=pulse(.15,.37,.63,.96)
 const openEyes=squint(mesh,pulse(.20,.285,.54,.72))
 const pelvis=V(0,625+y,-64*bend)
 set(b.Hips.position,pelvis.clone().multiplyScalar(METRES))
 const chest=rot(17*bend-6*lift,-6*joy,5*lift)
 const spine=rot(10*bend-3*lift,-3*joy,3*lift)
 const head=rot(9*bend-16*joy,-4*joy,11*joy)
 const neck=chest.clone().slerp(head,.55)
 pose('Spine',spine);pose('Chest',local(spine,chest))
 pose('Neck',local(chest,neck));pose('Head',local(neck,head))
 for(const s of [-1,1]){
  const side=s===1?'L':'R'
  const flick=s<0?kick:0
  const toe=17*pulse(.185,up,down,.602)+6*kick+36*flick
  const a=toe*rad
  // Roll around the toe until the foot leaves the ground, then tuck
  // just one heel back. Two rigid links meet at a forward-facing knee.
  const ankle=V(s*(67+98*flick),64*Math.cos(a)+91*Math.sin(a)+air+135*flick,
                91*(1-Math.cos(a))+64*Math.sin(a)-265*flick)
  const offset=name=>b[name+side].position.clone().divideScalar(METRES)
  const axis=ankle.sub(pelvis).sub(offset('Thigh'))
  const A=offset('Shin'),B=offset('Foot'),d=axis.length()
  axis.normalize()
  const pole=A.clone().addScaledVector(axis,-A.dot(axis)).normalize()
  pole.lerp(V(.13*s,0,1),pulse(0,.07,.77,.85))
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const along=(A.lengthSq()-B.lengthSq()+d*d)/(2*d)
  const knee=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,A.lengthSq()-along*along)))
  const thigh=aim(A,knee.clone()),shin=aim(B,axis.multiplyScalar(d).sub(knee))
  pose('Thigh'+side,thigh);pose('Shin'+side,local(thigh,shin))
  pose('Foot'+side,local(shin,rot(toe,14*flick,-8*flick)))

  // The elbows start curling just ahead of the shoulder swing.
  const pump=pulse(.11,.335,.49,.90)
  const curl=pulse(.07,.29,.63,.86)
  const upper=aim(offset('Forearm'),V(81*s,-77+s*17,78))
  const fore=aim(offset('Hand'),V(-48*s,140,32))
  const hand=aim(V(5*s,-63,2),V(-19*s,49,-28))
  pose('UpperArm'+side,new Quaternion().slerp(upper,pump))
  pose('Forearm'+side,new Quaternion().slerp(local(upper,fore),curl))
  pose('Hand'+side,new Quaternion().slerp(local(fore,hand),curl))
 }

 // Hair follows the head near the roots and settles later at the tips.
 const sway=pulse(.26,.53,.57,.79)-.18*pulse(.71,.80,.81,.98)
 const pivot=V(0,20,-62).multiplyScalar(METRES)
 const correction=local(head,rot(8*bend+11*sway,-3*joy,4*lift))
 for(let i=1;i<hairRows.length;i++){
  const q=new Quaternion().slerp(correction,ease(i,0,4))
  for(const s of [-1,0,1]){
   const p=b[hairName(i,s)].position
   set(p,p.clone().sub(pivot).applyQuaternion(q).add(pivot))
  }
 }
 return ()=>{openEyes();for(const [field,value] of saved)field.copy(value)}
}
