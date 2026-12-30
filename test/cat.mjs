import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {catPose,ground,waiting} from '../src/cat-path.mjs'
import {slots,plan} from '../src/stage.mjs'
import {createModel,METRES} from '../src/model/cheongsol.mjs'
import {pet} from '../src/model/pet.mjs'
import {unit,pitch} from '../src/rain.mjs'

const routes=slots.map((_,index)=>{
 const state=index<3?[]:['snack','umbrella']
 state[index]='cat'
 return plan(state).steps
})
routes.push(plan(['umbrella','cat']).steps)
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v)

test('both mirrored strokes meet the top of the cat head at each stop',()=>{
 const model=createModel(),tilt=pitch*Math.PI/180
 for(const steps of routes){
  const s=steps.find(s=>s.type==='pet')
  const [x,y]=ground(s.pos),yaw=s.face*Math.PI/180
  for(const t of [.39,.61]){
   const restore=pet(model,t,s.side)
   const hand=model.getObjectByName(s.side>0?'HandR':'HandL')
   const v=hand.localToWorld(new Vector3(-4*s.side,-30,0).multiplyScalar(METRES)).multiplyScalar(unit/METRES)
   const palm=[x+v.x*Math.cos(yaw)+v.z*Math.sin(yaw),
               y+(v.z*Math.cos(yaw)-v.x*Math.sin(yaw))*Math.sin(tilt)-v.y*Math.cos(tilt)]
   restore()
   const cat=catPose(s,'pet',t)
   // Crown (50,24), paw pivot (64,115) in the original 128 px artwork.
   const crown=[cat.point[0]-14*s.side*.76/128,cat.point[1]-(91+4*cat.nuzzle)*.76/128]
   assert.ok(cat.underHand && cat.contact>.95)
   assert.ok(distance(palm,crown)<.055)
  }
 }
})

test('all exits are continuous and the cat lands outside the next walking lane',()=>{
 for(const steps of routes){
  const i=steps.findIndex(s=>s.type==='pet'),pet=steps[i],leave=steps[i+1]
  assert.equal(leave.type,'leave')
  assert.deepEqual(catPose(pet,'pet',0).point,waiting(pet.take))
  assert.deepEqual(catPose(pet,'pet',1),catPose(leave,'leave',0))
  const end=catPose(leave,'leave',1)
  assert.equal(end.lift,0)
  assert.equal(end.walking,0)
  for(const move of steps.slice(i+2).filter(s=>s.next)){
   for(let j=0;j<=60;j++){
    const pos=move.pos.map((p,k)=>p+(move.next[k]-p)*j/60)
    assert.ok(distance(ground(pos),end.point)>.59)
   }
  }
 }
})

test('notice, speak, approach, pet and depart in each direction',()=>{
 for(const [i,slot] of slots.entries()){
  const steps=routes[i]
  const j=steps.findIndex(s=>s.type==='notice'),p=steps.findIndex(s=>s.type==='pet')
  assert.ok(j!==-1&&p>j+1)
  const look=steps[j],say=steps[j+1]
  assert.equal(look.speech,undefined)
  assert.ok(say.speech.includes('고양이'))
  assert.equal(say.face,look.face)
  assert.equal(say.tilt,look.tilt)
  const dx=slot.p[0]-look.pos[0],dy=slot.p[1]-look.pos[1]
  assert.ok(Math.abs(say.face-64.2-Math.atan2(dy,dx)*180/Math.PI)<.01)
  assert.equal(steps[p+1].type,'leave')
 }
})

test('pet at the store fork, notice the store, then resume running',()=>{
 const steps=routes[2]
 const a=steps.findIndex(s=>s.type==='leave')
 const b=steps.findIndex(s=>s.speech==='어, 매점이다!')
 assert.ok(a>=0&&b>a)
 assert.equal(steps[b+1].type,'run')
 assert.equal(steps.slice(a,b).some(s=>s.next),false)
})
