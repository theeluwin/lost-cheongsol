import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scenes,cases,playback} from './support/boards.mjs'
import {story} from '../src/content.mjs'
import {heading} from '../src/stage.mjs'

const scene=scenes.home
const {points,lines,results}=story.home

test('가로등과 분수대 방울을 함께 놓으면 반딧불이를 먼치로 착각한다',()=>{
 const simple=playback(scene,{flame:0})
 assert.equal(simple.result,'late')
 const {steps,result,summary}=playback(scene,{flame:0,bell:5})
 assert.equal(result,'fireflies')
 const ring=steps.findIndex(s=>s.event==='ring'&&s.spot===5)
 const pickup=steps.findIndex(s=>s.item==='bell')
 const sight=steps.findIndex(s=>s.speech===lines.eyes)
 assert.ok(ring>=0&&ring<pickup&&pickup<sight)
 assert.equal(steps[sight].face,heading(steps[sight].pos,points.glow))
 assert.equal(summary[1],'“'+results.fireflies.hintWithBell+'”')
 const direct=playback(scene,{flame:5})
 assert.equal(direct.result,'fireflies')
 assert.equal(direct.summary[1],'“'+results.fireflies.hint+'”')
})

for(const [bank,items] of Object.entries(cases.home.solutions)){
 test(bank+' · 다리를 건너 집을 바라본 다음 “집이다!”라고 외친다',()=>{
  const {result,steps}=playback(scene,items)
  assert.equal(result,'clear')
  const i=steps.findIndex(s=>s.event==='sightHome')
  const sight=steps[i]
  assert.ok(i>steps.findIndex(s=>s.event==='bridge'))
  assert.equal(sight.speech,lines.sightHome)
  assert.deepEqual(sight.pos,points[bank+'Bank'])
  assert.equal(sight.face,heading(sight.pos,scene.flag))
  const previous=steps[i-1]
  assert.equal((previous.face-sight.face+720)%360,0)
  assert.ok(i<steps.findIndex(s=>s.event==='unlock'))
 })
}
