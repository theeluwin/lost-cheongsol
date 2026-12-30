import {test} from 'node:test'
import assert from 'node:assert/strict'
import {heading,place} from '../src/stage.mjs'
import {boardFor,cases,playback,scenes} from './support/boards.mjs'

const {library,festival,harbor,home}=scenes

test('statue ending includes the souvenir photo, with or without a student ID',()=>{
 for(const items of [{book:1,cone:2,clip:3},{book:4,cone:5,clip:6,card:9}]){
  const {result,summary,steps}=playback(library,items)
  assert.equal(result,'lost')
  assert.equal(steps.at(-1).pose,'portrait')
  assert.equal(steps.at(-1).event,'portrait')
  assert.match(summary[0],/사진/)
  assert.doesNotMatch(summary.join(''),/닫혔/)
 }
})

test('changing the order of wristband and mic works through both entrances',()=>{
 for(const items of Object.values(cases.festival.solutions)){
  const {mic,band}=items
  assert.equal(playback(festival,{...items,mic:band,band:mic}).result,'clear')
 }
})

test('microphone check and balloon detour have distinct dialogue',()=>{
 const {result,steps}=playback(festival,cases.festival.endings.guest)
 assert.equal(result,'guest')
 const lines=steps.map(s=>s.speech??'').join(' ')
 assert.equal(lines.match(/내 마이크다/g)?.length,1)
 assert.doesNotMatch(lines,/관객/)
 const check=playback(festival,cases.festival.endings.market).steps.find(s=>s.event==='check')
 assert.match(check.speech,/원투쓰리/)
})

test('both approaches face the balloon cart before asking for a balloon',()=>{
 for(const items of [{mic:0},{mic:1,battery:8}]){
  const {steps}=playback(festival,items)
  const i=steps.findIndex(s=>s.speech==='나도 풍선 받을래!')
  assert.ok(i>0)
  assert.equal(steps[i-1].type,'turn')
  const towardCart=heading(steps[i].pos,[-11.58,1.18])
  assert.equal(steps[i].face,towardCart)
  assert.ok(Math.cos((steps[i-1].face-towardCart)*Math.PI/180)>.9999)
  assert.equal(steps.at(-1).result,'guest')
 }
})

test('the gulls call once at the sighting, with or without a ticket under them',()=>{
 for(const items of [{coin:0},{coin:0,ticket:3}]){
  const {steps}=playback(harbor,items)
  const calls=steps.filter(s=>s.event==='gulls')
  assert.equal(calls.length,1)
  assert.match(calls[0].speech,/갈매기/)
  assert.equal(steps.at(-1).result,'gulls')
 }
 assert.ok(!playback(harbor,{coin:0,ticket:2}).steps.some(s=>s.event==='gulls'))
})

test('look at the grill from both approaches, and keep the surprise at sea',()=>{
 for(const phone of [8,10,11]){
  const {steps}=playback(harbor,{...cases.harbor.solutions.direct,phone})
  const line=steps.find(s=>s.speech==='앗, 고기 탄다!')
  assert.ok(Math.cos((line.face-heading(line.pos,[5.6,6.93]))*Math.PI/180)>.999)
 }
 const {steps}=playback(harbor,cases.harbor.endings.boat)
 assert.equal(steps.at(-1).speech,'잠깐, 출항이요?')
 assert.ok(steps.some(s=>s.speech?.includes('길 좀')))
})

test('가로등에서 불을 밝히면 떡볶이 냄새를 따라가고 연못의 방울에 돌아선다',()=>{
 const scene=home
 const flame=boardFor(scene,{flame:0})
 const {result,steps}=scene.run(flame)
 assert.equal(result,'late')
 const smell=steps.find(s=>s.speech?.includes('냄새'))
 assert.equal(smell.face,heading(smell.pos,scene.slots[1].p))
 assert.ok(steps.findIndex(s=>s.event==='light')<steps.indexOf(smell))
 const stall=scene.run(place(flame,'bell',1))
 assert.equal(stall.result,'late')
 const ring=stall.steps.find(s=>s.event==='ring')
 assert.equal(ring.spot,1)
 assert.ok(stall.steps.indexOf(ring)<stall.steps.findIndex(s=>s.item==='bell'))
 const pond=scene.run(place(flame,'bell',2))
 assert.equal(pond.steps.find(s=>s.event==='ring').spot,2)
 assert.equal(pond.result,'bark')
})

test('carried bell calls Munchi, and timber can be brought to either bank',()=>{
 for(const items of [
  {bell:0,flame:1,brush:2,ball:9,plank:11,key:16},
  {bell:6,flame:5,brush:7,ball:10,plank:8,key:15},
  {bell:0,flame:3,brush:8,ball:10,plank:12,key:14}
 ]){
  const {steps,result}=playback(home,items)
  assert.equal(result,'clear')
  const when=e=>steps.findIndex(s=>s.event===e)
  const picked=k=>steps.findIndex(s=>s.item===k)
  assert.ok(picked('bell')>=0&&picked('bell')<when('ring'))
  assert.ok(steps[when('ring')].carried)
  assert.ok(picked('plank')>=0&&picked('plank')<when('bridge'))
  assert.equal(steps[when('bridge')].spot,items.key===15?13:14)
 }
})
