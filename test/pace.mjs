import {test} from 'node:test'
import assert from 'node:assert/strict'
import {places} from '../src/places.mjs'
import {movement} from '../src/playback.mjs'
import {cases,playback} from './support/boards.mjs'

test('motion ramps and pickup carry-through preserve position, yaw and stride',()=>{
 for(const scene of places){
  const {solutions,endings}=cases[scene.id]
  for(const items of [...Object.values(solutions),...Object.values(endings)]){
   const {steps}=playback(scene,items)
   let previous,at=scene.start
   for(const step of steps){
    assert.deepEqual(step.pos,at)
    if(step.next){
     at=step.next
     let before=0
     for(let k=0;k<=30;k++){
      const {f,weight}=movement(step,k/30)
      assert.ok(f>=before&&f<=1&&weight>=0&&weight<=1)
      before=f
     }
     assert.ok(Math.abs(1-before)<.00001)
     if(previous?.next&&previous.type===step.type){
      assert.equal(step.offset,previous.offset+previous.dist)
      const angle=movement(previous,1).angle-movement(step,0).angle
      assert.ok(Math.cos(angle*Math.PI/180)>.999)
     }else assert.equal(movement(step,0).weight,0)
    }
    previous=step
   }
  }
 }
})
