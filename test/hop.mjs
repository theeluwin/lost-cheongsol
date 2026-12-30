import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createModel,METRES} from '../src/model/cheongsol.mjs'
import {hop} from '../src/model/hop.mjs'
import {pitch,unit} from '../src/rain.mjs'
import {render} from '../src/model/still.mjs'

test('victory hop has one flight, grounded toes, and a reversible pose and smile',()=>{
 const model=createModel(),mesh=model.getObjectByName('BodyMesh')
 const rest=mesh.skeleton.bones.map(b=>[b,b.position.clone(),b.quaternion.clone()])
 const vertices=mesh.geometry.attributes.position.array
 const original=vertices.slice()
 const toes=['L','R'].map(side=>model.getObjectByName('Foot'+side))
 const point=(b,x=0,y=0,z=0)=>b.localToWorld(new Vector3(x,y,z).multiplyScalar(METRES))
 for(let i=0;i<=100;i++){
  const t=i/100,restore=hop(model,t)
  model.updateMatrixWorld(true)
  for(const [b] of rest)assert.ok(b.matrixWorld.elements.every(Number.isFinite))
  const feet=toes.map(b=>point(b,0,-64,91))
  for(const foot of feet){
   if(i>24&&i<55)assert.ok(foot.y>0)
   else {
    assert.ok(Math.abs(foot.y)<1e-6)
    assert.ok(Math.abs(foot.z-91*METRES)<1e-6)
   }
  }
  if(i===40){
   assert.ok(feet[0].y>.12&&feet[1].y>feet[0].y+.1)
   assert.ok(point(toes[1]).z<-.18)
   for(const s of ['R','L']){
    assert.ok(point(model.getObjectByName('Hand'+s)).y>point(model.getObjectByName('UpperArm'+s)).y)
   }
   assert.ok(vertices.some((v,k)=>v!==original[k]))
  }
  if(i%10===0){
   const w=258,h=344
   const data=render(model,{w,h,yaw:9,tilt:pitch,cy:1.12/unit,size:3.2/unit,aa:1})
   const pixels=new Uint32Array(data.buffer)
   assert.ok(pixels.some(v=>v))
   for(let k=0;k<w;k++)assert.ok(!pixels[k]&&!pixels[pixels.length-1-k])
   for(let k=0;k<h;k++)assert.ok(!pixels[k*w]&&!pixels[k*w+w-1])
  }
  restore()
  for(const [bone,p,q] of rest){
   assert.ok(p.equals(bone.position))
   assert.ok(q.equals(bone.quaternion))
  }
  assert.deepEqual(vertices,original)
 }
})
