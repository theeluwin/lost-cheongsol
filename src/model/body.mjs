// Rest pose and lengths use the same Y-up coordinates as rig.mjs.
import { Quaternion, Vector3 } from 'three'

const tau = 2 * Math.PI
const down = new Vector3(0, -1, 0)
const sides = [1,-1].map(s => ({
  s, side:s === 1 ? 'L' : 'R',
  shoulder:[88*s,875,0], elbow:[119*s,740,-5], wrist:[150*s,586,4],
  hip:[46*s,625,0], knee:[53*s,366,8], ankle:[67*s,64,0],
}))

// A rigid link with round ends centred exactly on the rotation axes.
// The shorter clothing links end with a flat coloured hem instead of a cap.
function link(loft,a,b,r0,r1,color,hem=null) {
  const origin=new Vector3(...a)
  const tangent=new Vector3(...b).sub(origin)
  const length=hem?.length ?? tangent.length()
  const frame=new Quaternion().setFromUnitVectors(down,tangent.normalize())
  const rows=[]
  function ring(y,r) { rows.push([y,0,0,r,r]) }
  function round(y,r,direction) {
    for(let k=1;k<=4;k++) {
      const angle=(direction===1?5-k:k)*Math.PI/8
      ring(y+direction*r*Math.sin(angle),Math.max(.35,r*Math.cos(angle)))
    }
  }
  round(0,r0,1)
  ring(0,r0)
  // Adjacent colours share the same taper. A very short transition avoids
  // extra end caps or changes to the surface normals along a stripe.
  if(hem) for(const [d] of hem.bands) {
    for(const distance of [d-.1,d]) ring(-distance,r0+(r1-r0)*distance/length)
  }
  ring(-length,r1)
  if(!hem) round(-length,r1,-1)
  else {
    ring(-length-1,r1-.7)
    ring(-length-1.5,r1-7)
  }
  const shape=point=>new Vector3(...point).applyQuaternion(frame).add(origin).toArray()
  const dye=hem ? (u,v,q,i,j)=>{
    const k=Math.floor((j-6)/2)
    return k<0?color:hem.bands[Math.min(k,hem.bands.length-1)][1]
  } : color
  loft(rows,dye,16,shape)
}

function torso({grid,loft,finish},p){
  loft([[966,0,0,21,21],[924,0,0,22,21],[900,0,0,29,25]],p.skin,16)
  finish('Neck')

  // Elliptical sections. The white insert shares both borders with the jacket.
  // y, half width, depth, insert half-angle, neck drop
  const rows=[
    [922,21,20,1.25,11],[915,38,29,1.04,11],
    [899,72,40,.73,4],[881,85,46,.61,0],[854,85,51,.55,0],
    [817,82,55,.47,0],[748,79,52,.31,0],[676,87,54,.035,0],
    [663,89,55,.035,0],[657,89,55,.035,0],[647,90,56,.035,0],
    [645,89,55,.035,0],[645,69,39,.035,0],[645,1,1,.035,0]
  ]
  function strip(first,last,front,color){
    grid(front?10:24,last-first,(u,v,i,j)=>{
      const [y,w,d,a,drop]=rows[first+j]
      const t=front?-a+2*a*u:a+(tau-2*a)*u
      const c=Math.cos(t)
      // Slightly square the lower rim to enclose both thigh caps in every stride.
      const power=1-.1*Math.max(0,Math.min(1,(740-y)/80))
      const curve=x=>Math.sign(x)*Math.abs(x)**power
      return [w*curve(Math.sin(t)),y-drop*Math.max(0,c)**2,d*curve(c)]
    },color)
  }
  strip(0,8,false,p.butter)
  strip(0,1,true,p.coral)
  strip(1,7,true,p.cream)
  strip(7,8,true,p.butter)
  for(const front of [true,false]) {
    strip(8,9,front,p.coral)
    strip(9,13,front,p.butter)
  }
  finish('Jacket')
}

export function body(api,p) {
  const {loft,finish}=api
  torso(api,p)
  for(const {s,side,shoulder,elbow,wrist} of sides) {
    link(loft,[39*s,881,0],shoulder,28,30,p.butter)
    finish('Sleeves','Chest')
    link(loft,shoulder,elbow,29.4,27,p.butter)
    finish('Sleeves','UpperArm'+side)
    link(loft,elbow,wrist,26.4,25.5,p.butter,{bands:[[145,p.coral],[151,p.butter]]})
    finish('Sleeves','Forearm'+side)
  }
  for(const {s,side} of sides) {
    loft([[598,147*s,3,11,13],[579,151*s,4,14,19],[550,156*s,5,14,19],
      [535,157*s,6,12,16],[526,156*s,6,8,10],[523,155*s,6,2,3]],p.skin,12)
    finish('Hands','Hand'+side)
  }

  // Pelvis covers the two closed ends of the shorts during the stride.
  loft([[665,0,0,75,44],[626,0,0,86,50],[614,0,0,87,50],
    [594,0,0,77,43],[583,0,0,54,27],[579,0,0,24,8]],p.denim,24)
  finish('Shorts','Hips')
  for(const {side,hip,knee} of sides) {
    link(loft,hip,knee,40.4,43,p.denim,{length:143,bands:[[127,p.cuff]]})
    finish('Shorts','Thigh'+side)
  }
  for(const {side,hip,knee,ankle} of sides) {
    // Hide the start of the taper inside the shorts, avoiding a second hip shell.
    const start=hip.map((v,i)=>v+(knee[i]-v)*.43)
    link(loft,start,knee,35.5,29,p.skin)
    finish('Legs','Thigh'+side)
    link(loft,knee,ankle,28.4,16.5,p.skin)
    finish('Legs','Shin'+side)
  }
  for(const {s,side} of sides) {
    // Heel −30, toe +91. The clip solver rolls the foot about these two points.
    loft([[77,0,0,11,11],[64,0,0,16,16],[47,0,3,18,23],[30,0,17,21,43],
      [17,0,29,23,60],[8,0,30,23,62],[0,0,30.5,20,60.5]],p.skin,16,
      ([x,y,z],h,d)=>[s*(67+.109*z)+x*(1+.1*d),y,z])
    finish('Feet','Foot'+side)
  }
}
