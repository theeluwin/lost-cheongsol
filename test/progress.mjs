import {test} from 'node:test'
import assert from 'node:assert/strict'
import {progress} from '../src/progress.mjs'

const count=6

test('clearing unlocks the next place immediately, through replay and reload',()=>{
 const values=new Map()
 const storage=()=>({getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)})
 const state=progress(count,storage)
 state.clear(4)
 assert.equal(state.completed(),0)
 for(let i=0;i<count;i++){
  assert.equal(state.resume(),i)
  for(let j=0;j<count;j++){
   assert.equal(state.unlocked(j),j<=i)
   assert.equal(state.replay(j),j<i)
  }
  state.clear(i)
  assert.ok(state.replay(i))
  state.clear(0)
  for(const p of [state,progress(count,storage)]){
   assert.equal(p.unlocked(i+1),i<count-1)
   assert.equal(p.replay(i+1),false)
   assert.equal(p.completed(),i+1)
   assert.equal(p.resume(),(i+1)%count)
  }
 }
})

test('corrupt storage starts at the first place',()=>{
 for(const value of [-4,1.5,7,'x']){
  const state=progress(count,()=>({getItem:()=>value}))
  assert.equal(state.completed(),0)
 }
})

test('play can continue in memory when storage throws',()=>{
 const state=progress(count,()=>{throw Error('storage unavailable')})
 state.clear(0)
 state.clear(1)
 assert.equal(state.resume(),2)
})
