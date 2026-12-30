import assert from 'node:assert/strict'
import {catPose,ground} from '../../src/cat-path.mjs'
import {heading} from '../../src/stage.mjs'

// These are the puzzle invariants, independently of the production config.
const requirements={
 wind:['clip'],gate:['card'],return:['book'],beat:['phones','tape'],
 rhythm:['phones','shoes','tape'],wipe:['pizza','towel'],
 west:['mic','band'],east:['mic','band'],check:['mic','battery'],power:['cable'],secure:['gaffer','cable'],
 photo:['coin'],stamp:['ticket','stamp'],fan:['phone','fan'],grill:['tongs'],
 fetch:['flame'],call:['bell'],groom:['brush'],bridge:['plank'],unlock:['key']
}
const milestones={
 campus:[],library:['wind','gate','return'],studio:['beat','rhythm','wipe'],
 festival:['power','secure'],harbor:['photo','stamp','fan','grill'],
 home:['light','ring','peek','call','fetch','emerge','groom','follow','found','bridge','unlock']
}
const alternatives={
 library:['picnicLane','cafeLane'],studio:['flowerLane','parkLane'],
 festival:['west','east'],harbor:['direct','coast','pier']
}

function checkCaption(text){
 assert.equal(typeof text,'string')
 assert.ok(text.trim())
 assert.doesNotMatch(text,/undefined|\[object Object\]|\uFFFD/)
}

function checkClear(scene,board,steps,taken){
 const {id,tools}=scene
 const events=steps.map(s=>s.event).filter(Boolean)
 const order=milestones[id]
 assert.deepEqual(events.filter(e=>order.includes(e)),order)
 assert.equal(board.filter(Boolean).length,tools.length)

 // Signs and cones stay on the road. A ball can lure the dog in place.
 const portable=tools.filter(k=>!['cone','sign'].includes(k)&&(k!=='ball'||events.includes('toss')))
 assert.deepEqual(taken,new Set(portable))
 if(id==='campus')return 'lab'
 if(id==='home'){
  assert.ok([9,10].includes(board.indexOf('ball'))||events.includes('toss'))
  const {spot}=steps.find(s=>s.event==='bridge')
  assert.ok([13,14].includes(spot))
  return spot===13?'north':'west'
 }
 const traveled=events.filter(e=>alternatives[id].includes(e))
 assert.equal(traveled.length,1)
 const [branch]=traveled
 if(id==='library')assert.equal(board[branch==='picnicLane'?2:5],'cone')
 if(id==='festival'){
  assert.ok(events.includes('check'))
  assert.equal(board[branch==='west'?4:10],'sign')
 }
 return branch
}

export function checkTrace(scene,board,{summary,result,steps}){
 assert.equal(steps.at(-1)?.result,result)
 assert.equal(summary.length,2)
 summary.forEach(checkCaption)
 const taken=new Set()
 let at=scene.start
 for(const [i,s] of steps.entries()){
  assert.ok(s.duration>0&&Number.isFinite(s.duration)&&Number.isFinite(s.face))
  assert.deepEqual(s.pos,at)
  if(s.next){
   const distance=Math.hypot(s.next[0]-at[0],s.next[1]-at[1])
   assert.ok(s.type==='walk'||s.type==='run')
   assert.ok(Math.abs(distance-s.dist)<1e-8)
   at=s.next
  }
  if(s.held||s.wet)assert.ok(scene.water)
  if(s.item){
   assert.equal(board[s.take],s.item)
   assert.ok(!taken.has(s.item))
   taken.add(s.item)
  }
  if(s.type==='pet'){
   const leave=steps[i+1]
   assert.equal(leave.type,'leave')
   assert.deepEqual(catPose(s,'pet',0).point,ground(scene.slots[s.take].p))
   assert.deepEqual(catPose(s,'pet',1).point,catPose(leave,'leave',0).point)
  }
  if(s.tilt&&s.spot!==undefined){
   const direction=heading(s.pos,scene.slots[s.spot].p)
   assert.ok(Math.cos((direction-s.face)*Math.PI/180)>.99999)
  }
  if(s.type==='say'||s.speech!==undefined){
   checkCaption(s.speech)
   assert.ok(!s.speech.endsWith('.'))
  }
  if(s.event==='fetch')assert.ok(taken.has('ball')||board[s.spot]==='ball')
  assert.notEqual(s.pose,'dance')
  for(const tool of requirements[s.event]??[])assert.ok(taken.has(tool),s.event+' before '+tool)
 }
 if(result==='clear')return checkClear(scene,board,steps,taken)
}
