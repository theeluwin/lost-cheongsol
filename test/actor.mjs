import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {pet} from '../src/model/pet.mjs'
import {sit} from '../src/model/sit.mjs'
import {makeStride,viewport} from '../src/actor.mjs'
import {createModel,METRES} from '../src/model/cheongsol.mjs'
import {gaits} from '../src/model/motion.mjs'
import {unit} from '../src/rain.mjs'

test('running and walking start at rest, roll onto the ground and return to rest at any distance',()=>{
 const model=createModel(),stride=makeStride(model)
 const feet=['FootL','FootR'].map(key=>model.getObjectByName(key))
 const points=()=>feet.flatMap(foot=>[-30,91].map(z=>foot.localToWorld(
  new Vector3(0,-64,z).multiplyScalar(METRES)
 ).multiplyScalar(unit/METRES)))
 const still=points()
 for(const [gait,g] of [['walk',gaits.Walk],['run',gaits.Run]]){
  const distance=g.stride*unit
  for(let i=0;i<28;i++){
   const d=i/28*distance
   for(const weight of [0,.002,.1,.25,.5,.75,.9,1]){
    stride.sample(gait,d,weight)
    const pose=points()
    const low=Math.min(...pose.map(p=>p.y))
    // Permit submillimetre interpolation error between baked frames.
    assert.ok(low>-.0015)
    if(gait==='walk')assert.ok(low<.001)
    if(weight<=.002)pose.forEach((p,j)=>assert.ok(p.distanceTo(still[j])<.003))
    stride.reset()
   }
  }
  stride.sample(gait,.18,1)
  const heel=points()
  stride.sample(gait,.18+distance,1)
  points().forEach((p,j)=>assert.ok(p.distanceTo(heel[j])<.00001))
  stride.stop()
  points().forEach((p,j)=>assert.ok(p.distanceTo(still[j])<.00001))
 }
})

test('bench and cat poses plant both feet and leave the walking rig unchanged',()=>{
 const model=createModel()
 const bones=model.getObjectByName('BodyMesh').skeleton.bones
 const rest=bones.map(b=>[b.position.clone(),b.quaternion.clone()])
 const feet=['FootL','FootR'].map(name=>model.getObjectByName(name))
 const soles=feet.map(b=>b.getWorldPosition(new Vector3()))
 for(const pose of [t=>sit(model,t),t=>sit(model,1,t),t=>pet(model,t,1),t=>pet(model,t,-1)]){
  for(let i=0;i<=30;i++){
   const restore=pose(i/30)
   model.updateMatrixWorld(true)
   for(const b of bones)assert.ok(b.matrixWorld.elements.every(Number.isFinite))
   feet.forEach((b,j)=>assert.ok(b.getWorldPosition(new Vector3()).distanceTo(soles[j])<1e-6))
   restore()
   bones.forEach((b,j)=>{
    assert.ok(b.position.equals(rest[j][0]))
    assert.ok(b.quaternion.equals(rest[j][1]))
   })
  }
 }
})

test('body sampling density stays high even when expanding the frame for the sprinkler',()=>{
 for(const width of [390,844,1200,1920])for(const dpr of [1,2,3]){
  const walk=viewport(width,dpr,false),rain=viewport(width,dpr,true)
  assert.ok(walk.ppm>2*320/6.72 && rain.ppm>=walk.ppm)
  assert.ok(walk.aa>=2)
  assert.ok(rain.h/rain.ppm>6.7 && rain.w/rain.ppm>5.8)
 }
})
