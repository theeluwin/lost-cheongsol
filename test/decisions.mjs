import {test} from 'node:test'
import assert from 'node:assert/strict'
import {places,labels} from '../src/places.mjs'
import {place,project,projectionWidth,W} from '../src/stage.mjs'
import {signals} from '../src/guide.mjs'
import {boardFor,cases} from './support/boards.mjs'
import {checkTrace} from './support/trace.mjs'

test('distinct inventories, reachable slot marks and valid signal targets',t=>{
 const previous=W
 t.after(()=>projectionWidth(previous))
 assert.deepEqual(places.map(s=>s.tools.length),[3,4,5,6,6,6])
 assert.deepEqual(Object.keys(cases),places.map(s=>s.id))
 const all=places.flatMap(s=>s.tools)
 assert.equal(new Set(all).size,all.length)
 for(const scene of places){
  projectionWidth(scene.width)
  assert.equal(new Set(scene.slots.map(s=>s.place)).size,scene.slots.length)
  for(const {place,p} of scene.slots){
   assert.ok(place)
   assert.ok(project(p).every(x=>x>=5&&x<95),place)
  }
  for(const key of scene.tools){
   assert.ok(labels[key],key)
   for(const [, ...targets] of signals[key]??[])for(const index of targets)assert.ok(scene.slots[index])
  }
 }
})

for(const scene of places){
 const {solutions,endings,changes}=cases[scene.id]
 test(scene.name+' · 성공 경로와 실패 엔딩',()=>{
  for(const [branch,items] of Object.entries(solutions)){
   const board=boardFor(scene,items),route=scene.run(board)
   assert.equal(route.result,'clear',branch)
   assert.equal(checkTrace(scene,board,route),branch)
  }
  for(const [ending,items] of Object.entries(endings)){
   const board=boardFor(scene,items),route=scene.run(board)
   assert.equal(route.result,ending,JSON.stringify(items))
   checkTrace(scene,board,route)
  }
 })
 test(scene.name+' · 물건 하나의 위치가 진로를 바꾼다',()=>{
  const board=boardFor(scene,Object.values(solutions)[0])
  for(const [key,to,outcome] of changes){
   assert.notEqual(board[to],key)
   const next=place(board,key,to)
   assert.equal(next[to],key)
   assert.equal(next.filter(Boolean).length,scene.tools.length)
   assert.equal(scene.run(next).result,outcome,key+' → '+to)
  }
 })
}
