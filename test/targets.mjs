import {test} from 'node:test'
import assert from 'node:assert/strict'
import {closestSlot} from '../src/targets.mjs'
const box=(x,y,w)=>({left:x-w/2,top:y-w*.4,width:w,height:w*.8})
test('drops snap from the verge, with a larger minimum on touch',()=>{
 const small=[box(100,100,34)]
 assert.equal(closestSlot(small,142,100),0)
 assert.equal(closestSlot(small,152,100,true),0)
 assert.equal(closestSlot(small,152,100),-1)
 assert.equal(closestSlot(small,100,43,true),-1)
 assert.equal(closestSlot([box(0,0,82)],75,40),0)
})
test('nearest drop target wins, with a small dead band for pointer jitter',()=>{
 const pair=[box(50,90,45),box(94,90,45)]
 assert.equal(closestSlot(pair,70,90),0)
 assert.equal(closestSlot(pair,73,90,true,0),0)
 assert.equal(closestSlot(pair,77,90,true,0),1)
 assert.equal(closestSlot(pair,50,90,true,1),0)
 assert.equal(closestSlot(pair,143,120,false,1),-1)
})
