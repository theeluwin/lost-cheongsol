import {test} from 'node:test'
import assert from 'node:assert/strict'
import {plan,slots,bench} from '../src/stage.mjs'
import {boardFor,cases,enumerate,scenes} from './support/boards.mjs'
import {checkTrace} from './support/trace.mjs'

const {campus}=scenes

test('all 136 campus arrangements preserve motion, shelter and bench interactions',()=>{
 const wins=[],outcomes=new Set()
 let count=0
 enumerate(campus,state=>{
  count++
  const route=campus.run(state)
  checkTrace(campus,state,route)
  const {steps,result}=route
  const last=steps.at(-1).pos
  const moves=steps.filter(s=>s.next)
  for(const move of moves){
   const distance=Math.hypot(...move.next.map((x,i)=>x-move.pos[i]))
   assert.equal(move.duration,distance/(move.type==='run'?4.4:1.95))
  }
  if(result==='store'||result==='distraction'){
   assert.deepEqual(last,[6.22,-2.64])
   assert.deepEqual(moves.slice(-2).map(s=>s.type),['run','run'])
   assert.equal(moves.at(-1).offset,state[2]?0:moves.at(-2).dist)
  }
  for(const [j,s] of steps.entries()){
   if(s.item==='cat'){
    assert.equal(s.type,'pet')
    assert.equal(steps.slice(0,j).filter(m=>m.next).at(-1).type,'run')
    const slot=state.indexOf('cat')
    assert.equal(s.take,slot)
    assert.equal(s.side,slot===3?-1:1)
    assert.equal(s.face,s.side*55)
    assert.ok(Math.hypot(...slots[slot].p.map((x,k)=>x-s.pos[k]))<.81)
   }
  }
  const held=steps.filter(s=>s.held)
  if(result==='wet')assert.deepEqual(last,[-2.24,-.1])
  if(['clear','rest','nap'].includes(result)){
   assert.deepEqual(held.map(s=>s.type),['open','walk','close'])
   assert.deepEqual(held[0].pos,slots[1].p)
   assert.deepEqual(held[2].pos,[-2.24,1.68])
   assert.equal(held[0].next,undefined)
   assert.equal(held[2].next,undefined)
   assert.equal(held[0].face,held[1].face)
   assert.equal(held[2].face,held[1].face)
  }else assert.equal(held.length,0)
  if(['nap','rest'].includes(result)){
   assert.deepEqual(last,bench)
   assert.equal(steps.at(-2).type,'sit')
   assert.equal(steps.at(-1).seated,true)
   assert.equal(steps.at(-1).nap,true)
  }
  if(result==='clear'){
   assert.deepEqual(last,[3.5,1.68])
   assert.deepEqual(moves.slice(-2).map(s=>s.type),['run','walk'])
  }
  outcomes.add(result)
  if(result==='clear')wins.push(state.slice())
 })
 assert.equal(count,136)
 assert.deepEqual(wins,[boardFor(campus,cases.campus.solutions.lab)])
 assert.equal(outcomes.size,6)
})

test('short campus boards treat omitted slots as empty',()=>{
 assert.equal(plan([]).result,'store')
 assert.equal(plan(['snack']).result,'wet')
 assert.equal(plan(['snack','umbrella']).result,'rest')
})
