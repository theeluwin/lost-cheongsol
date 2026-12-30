import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {load} from 'js-yaml'
import {places} from '../../src/places.mjs'
import {performanceSteps} from '../../src/playback.mjs'

export const scenes=Object.fromEntries(places.map(scene=>[scene.id,scene]))
export const cases=load(readFileSync(new URL('./routes.yml',import.meta.url),'utf8'))

export function boardFor(scene,items={}){
 const board=scene.slots.map(()=>null)
 for(const [key,i] of Object.entries(items)){
  assert.ok(scene.tools.includes(key),scene.id+' unknown item '+key)
  assert.ok(Number.isInteger(i)&&i>=0&&i<board.length,scene.id+' invalid slot '+i)
  assert.equal(board[i],null,scene.id+' duplicate slot '+i)
  board[i]=key
 }
 return board
}

export function playback(scene,items){
 const route=scene.run(boardFor(scene,items))
 return {...route,steps:performanceSteps(route.steps)}
}

// Each item is absent or occupies one free slot. The callback borrows the
// board for a single visit. Copy it only if a test needs a saved example.
export function enumerate({slots,tools},visit){
 const board=slots.map(()=>null)
 function put(i,n){
  if(i===tools.length)return visit(board,n)
  put(i+1,n)
  for(let j=0;j<board.length;j++)if(board[j]===null){
   board[j]=tools[i]
   put(i+1,n+1)
   board[j]=null
  }
 }
 put(0,0)
}
