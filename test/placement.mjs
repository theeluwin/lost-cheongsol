import {test} from 'node:test'
import assert from 'node:assert/strict'
import {place,project,projectionWidth,W} from '../src/stage.mjs'
import {previewTrail,trailOrigin,signals} from '../src/guide.mjs'
import {places} from '../src/places.mjs'
import {enumerate,scenes} from './support/boards.mjs'

test('a drop swaps two placed items, replaces from inventory or removes',()=>{
 const board=['snack','cat']
 assert.deepEqual(place(board,'cat',0),['cat','snack'])
 assert.deepEqual(place(board,'cat',-1),['snack',null])
 assert.deepEqual(place(board,'umbrella',0),['umbrella','cat'])
 assert.deepEqual(board,['snack','cat'])
})

function trailLayer(){
 return {dataset:{},innerHTML:'',replaceChildren(){this.innerHTML=''}}
}

test('an item reveals a single local trail including wrong turns, never every exit',t=>{
 const w=W
 t.after(()=>projectionWidth(w))
 const ink=trailLayer()
 for(const scene of places){
  projectionWidth(scene.width)
  for(const key of scene.tools){
   previewTrail(ink,scene,key,-1)
   assert.equal(ink.innerHTML,'')
   for(const [i,{p}] of scene.slots.entries()){
    previewTrail(ink,scene,key,i)
    const sight=(signals[key]||[]).filter(([, ...lane])=>lane.includes(i))
    assert.ok(sight.length<=1)
    if(!sight.length){assert.equal(ink.innerHTML,'');continue}
    assert.equal(ink.innerHTML.match(/rotate\(/g)?.length,1)
    const theta=Number(ink.innerHTML.match(/rotate\(([^)]+)\)/)[1])*Math.PI/180
    const [a,b]=project(sight[0][0]),[x,y]=project(p)
    assert.ok(Math.cos(theta-Math.atan2((y-b)*.71,x-a))>.9999)
    const end=Array.from(ink.innerHTML.matchAll(/translate\(([-.\d]+) 0\) scale\(([-.\d]+)/g)).at(-1)
    const tip=Number(end[1])+3*Number(end[2])
    const gap=Math.hypot((x-a)*10,(y-b)*7.1)-tip
    assert.ok(gap>=15*Math.min(1.58,35/W),key+' chevron overlaps slot '+i)
    assert.doesNotMatch(ink.innerHTML,/NaN|Infinity|<text/)
   }
  }
 }
 assert.ok(trailOrigin('cat',2))
 assert.ok(trailOrigin('ball',10))
 assert.equal(trailOrigin('cat',0),undefined)
 assert.equal(trailOrigin('mic',16),undefined)
 assert.equal(trailOrigin('band',16),undefined)
})

test('bell footprints match the audible chime after drops and swaps',()=>{
 const scene=scenes.home
 const ink=trailLayer()
 enumerate({slots:scene.slots,tools:['flame','bell']},board=>{
  for(const slot of board.keys()){
   previewTrail(ink,scene,'bell',slot,board)
   const next=place(board,'bell',slot)
   const sound=scene.run(next).steps.some(s=>s.event==='ring'&&!s.carried&&s.spot===slot)
   assert.equal(Boolean(ink.innerHTML),sound,'flame '+board.indexOf('flame')+', bell '+board.indexOf('bell')+' → '+slot)
  }
 })
})
