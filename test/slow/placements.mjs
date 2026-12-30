import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {load} from 'js-yaml'
import {places} from '../../src/places.mjs'
import {cases,enumerate} from '../support/boards.mjs'
import {checkTrace} from '../support/trace.mjs'

const counts=load(readFileSync(new URL('./counts.yml',import.meta.url),'utf8'))

function checkCoverage(scene,totals,branches,bySize){
 const {id,tools,slots}=scene
 // Independent count C(tools,k) × P(slots,k) for boards using k items.
 let expected=1
 for(const [k,n] of bySize.entries()){
  if(k)expected=expected*(tools.length-k+1)*(slots.length-k+1)/k
  assert.equal(n,expected,'boards using '+k+' items')
 }
 assert.deepEqual(totals,counts[id].outcomes)
 assert.deepEqual(branches,counts[id].branches)
 // Every outcome and alternate winning route needs a fast regression case.
 assert.deepEqual(Object.keys(totals).sort(),['clear',...Object.keys(cases[id].endings)].sort())
 assert.deepEqual(Object.keys(branches).sort(),Object.keys(cases[id].solutions).sort())
}

for(const scene of places)test(scene.name+' · 모든 배치',t=>{
 const {id,slots,tools}=scene
 const totals={},branches={},bySize=Array(tools.length+1).fill(0)
 const codes=Object.fromEntries(tools.map((k,i)=>[k,i+1]))
 const base=slots.length*tools.length+1
 assert.ok(Number.isSafeInteger(base**tools.length))
 const seen=new Map()

 // Check every ending and pickup, and inspect every winning trace in full.
 // Failed routes often differ only in items never reached. Key the more
 // expensive motion checks by ending and ordered (slot, item) pairs.
 enumerate(scene,(board,n)=>{
  const route=scene.run(board)
  const {result,steps}=route
  bySize[n]++
  totals[result]=(totals[result]??0)+1
  if(!steps.length||steps[steps.length-1].result!==result)assert.fail('Invalid ending '+JSON.stringify(board))
  if(result!=='clear'){
   let trace=0
   for(const s of steps)if(s.item){
    if(board[s.take]!==s.item)assert.fail('Wrong pickup '+JSON.stringify(board))
    trace=trace*base+s.take*tools.length+codes[s.item]
   }
   if(!seen.has(result))seen.set(result,new Set())
   const traces=seen.get(result)
   if(traces.has(trace))return
   traces.add(trace)
  }
  try{
   const branch=checkTrace(scene,board,route)
   if(branch)branches[branch]=(branches[branch]??0)+1
  }catch(error){
   throw new Error(id+' '+JSON.stringify(board),{cause:error})
  }
 })
 checkCoverage(scene,totals,branches,bySize)
 t.diagnostic(bySize.reduce((a,b)=>a+b)+' boards, '+Object.keys(totals).length+' outcomes, '+totals.clear+' wins')
})
