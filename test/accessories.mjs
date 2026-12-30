import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createModel,METRES} from '../src/model/cheongsol.mjs'
import {hop} from '../src/model/hop.mjs'
import {pet} from '../src/model/pet.mjs'
import {sit} from '../src/model/sit.mjs'
import {outfit} from '../src/accessories.mjs'
import {palm,stageVector,unit} from '../src/rain.mjs'

test('accessory projection agrees with skin yaw and depth',()=>{
 const a=.9/Math.hypot(.9,.435),b=.435/Math.hypot(.9,.435)
 const p=new Vector3(-.31,1.82,.23)
 for(let yaw=-180;yaw<=180;yaw+=5){
  const {x,y,z}=stageVector(p,yaw),r=yaw*Math.PI/180
  assert.ok(Math.abs((a*x+b*y)-(p.x*Math.cos(r)+p.z*Math.sin(r)))<1e-9)
  assert.ok(Math.abs((b*x-a*y)-(p.z*Math.cos(r)-p.x*Math.sin(r)))<1e-9)
  assert.equal(z,p.y)
 }
})

test('the headband follows the animated head without drifting',()=>{
 const model=createModel(),head=model.getObjectByName('Head')
 const sample=yaw=>{
  const gear=outfit(model,new Set(['phones']),1,{yaw,cover:0})
  const p=new Vector3().fromArray(gear.props.out)
  gear.restore()
  return p
 }
 // At the map's north heading, stage coordinates are (-X, Z, Y).
 const {x,y,z}=sample()
 const offset=head.worldToLocal(new Vector3(-x,z,y).multiplyScalar(METRES/unit))
 for(const t of [0,.21,.395,.5,.72,1]){
  const restore=hop(model,t),yaw=9+85*t
  const expected=stageVector(head.localToWorld(offset.clone()).multiplyScalar(unit/METRES),yaw)
  assert.ok(expected.distanceTo(sample(yaw))<1e-8)
  restore()
 }
})

test('handheld props stay above ground, in hand and leave the animated pose intact',()=>{
 const model=createModel(),bones=model.getObjectByName('BodyMesh').skeleton.bones
 for(const [item,action] of [['umbrella','pet'],['umbrella','sit'],['umbrella','raise'],['umbrella','hop'],['mic','hop']]){
  for(const side of item==='mic'?[-1]:[-1,1])for(let i=0;i<=32;i++){
   const progress=i/32,yaw=action==='pet'?55*side:action==='sit'?-25.8:action==='raise'?154.2:9
   const restore=action==='hop'?hop(model,progress):action==='pet'?pet(model,progress,side):
    action==='sit'?sit(model,progress):null
   const rest=bones.map(b=>b.quaternion.clone())
   const gear=outfit(model,new Set([item]),side,{action,yaw,progress,cover:action==='raise'?progress:0})
   const {out,f}=gear.props
   assert.ok(f.every(i=>i>=0&&i<out.length/6))
   assert.ok(out.every(Number.isFinite))
   const grip=palm(model,side,yaw)
   let min=Infinity
   for(let k=0;k<out.length;k+=6){
    const p=new Vector3().fromArray(out,k)
    assert.ok(p.z>.015)
    min=Math.min(min,p.distanceTo(grip))
   }
   assert.ok(min<.052)
   gear.restore()
   bones.forEach((b,j)=>assert.ok(b.quaternion.equals(rest[j])))
   restore?.()
  }
 }
})

test('both bench approaches plant the ferrule outside the knees through the sleeping pose',()=>{
 const model=createModel(),yaw=-25.8
 for(const side of [1,-1]){
  let fixed,previous
  for(let i=0;i<=120;i++){
   const t=i/60,progress=t<=1?t:t-1,action=t<=1?'sit':'sleep'
   const restore=sit(model,Math.min(1,t),Math.max(0,t-1))
   const gear=outfit(model,new Set(['umbrella']),side,{action,progress,yaw,cover:0})
   const grip=palm(model,side,yaw)
   const tip=new Vector3(),{out}=gear.props
   let n=0
   // Average the end ring of the brass ferrule.
   for(let k=0;k<out.length;k+=6){
    if(out[k+3]!==180||out[k+4]!==109)continue
    const p=new Vector3().fromArray(out,k)
    if(p.distanceTo(grip)>.94){tip.add(p);n++}
   }
   tip.divideScalar(n)
   assert.ok(tip.x*side>.4&&tip.y<0&&tip.z>.016)
   assert.ok(Math.abs(tip.distanceTo(grip)-.955)<1e-6)
   if(t>=.26){
    fixed??=tip
    assert.ok(tip.distanceTo(fixed)<1e-6)
    assert.ok(tip.z<.026)
   }
   if(previous)assert.ok(previous.distanceTo(tip)<.014)
   previous=tip
   gear.restore();restore()
  }
 }
})
