import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createModel,METRES} from '../src/model/cheongsol.mjs'
import {wet} from '../src/model/wet.mjs'
import {cover,raise,flinchCover,stream,sprayAt,unit,weather} from '../src/rain.mjs'
import {plan} from '../src/stage.mjs'

test('the front jets land first on hair and then on raised hands',()=>{
 const route=plan(['snack'])
 assert.equal(route.result,'wet')
 const {pos}=route.steps.at(-1)
 const centre=sprayAt.map((x,i)=>x-pos[i])
 const model=createModel()
 const bones=model.getObjectByName('BodyMesh').skeleton.bones
 const rest=bones.map(b=>b.quaternion.clone())
 for(let i=0;i<=40;i++){
  const t=i/40
  const restore=wet(model,t)
  const shield=flinchCover(t)
  for(const side of [-1,1]){
   const {point,hit}=stream(side,-1,centre,shield)
   assert.ok(hit>.5&&hit<1)
   const contact=point(hit)
   assert.ok(Math.hypot(contact.x,contact.y)<.15)
   assert.ok(contact.z>2&&contact.z<2.15)
   if(t>.3){
    const hand=model.getObjectByName(side>0?'HandL':'HandR')
    const palm=hand.localToWorld(new Vector3(0,-33,0).multiplyScalar(METRES))
    assert.ok(Math.abs(contact.z-palm.y*unit/METRES)<.06)
   }
  }
  const props=weather(pos,t*1.75,null,0,t)
  assert.ok(props.out.every(Number.isFinite))
  restore()
  bones.forEach((b,j)=>assert.ok(b.quaternion.equals(rest[j])))
 }
})

test('water stops at the open canopy and clears the moving edge',()=>{
 const model=createModel()
 const arm=model.getObjectByName('UpperArmR')
 const original=arm.quaternion.clone()
 const pose=raise(model,1)
 const shield=cover(pose.grip,1)
 pose.restore()
 assert.ok(arm.quaternion.equals(original))
 for(const side of [-1,1])for(const lane of [-1,0,1]){
   assert.equal(stream(side,lane,[0,0],null).hit,1)
   for(let i=-160;i<=160;++i){
    const {point,hit}=stream(side,lane,[0,i*.01],shield)
    if(i===0)assert.ok(hit<1)
    if(Math.abs(i)>138)assert.equal(hit,1)
    if(hit===1)continue
    const p=point(hit)
    assert.ok(hit>.5 && p.z>=shield.height(1)-.0001)
    const x=p.x-shield.centre.x,y=p.y-shield.centre.y
    // A regular polygon is the intersection of its edge half-spaces.
    let radial=0
    for(let j=0;j<10;j++){
     const a=Math.PI*(2*j+1)/10
     radial=Math.max(radial,(x*Math.cos(a)+y*Math.sin(a))/(shield.radius*Math.cos(Math.PI/10)))
    }
    assert.ok(radial<=1)
    assert.ok(Math.abs(p.z-shield.height(radial))<.0001)
   }
 }
})
