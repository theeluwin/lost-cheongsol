import {test} from 'node:test'
import assert from 'node:assert/strict'
import {paint,render} from '../src/model/still.mjs'

// Move a prop across the canvas, clip the edge, then leave an empty frame.
// A full render into new buffers acts as the reference for each partial upload.
test('partial uploads erase old silhouettes across moves, resizes and sampling changes',()=>{
 const buffers={}
 for(const [w,h] of [[48,36],[36,48]]){
  const canvas=new Uint8ClampedArray(w*h*4)
  let uploaded=0,frames=0
  const ctx={putImageData(data,x,y,left,top,width,height){
   assert.ok(x===0&&y===0&&left>=0&&top>=0&&left+width<=w&&top+height<=h)
   uploaded+=width*height
   for(let j=top;j<top+height;j++){
    const offset=(j*w+left)*4
    canvas.set(data.subarray(offset,offset+4*width),offset)
   }
  }}
  for(const aa of [2,1,3,2]){
   for(const x of [-.86,.79,1.02,4,null,.35]){
    const frame=buffers=>render(null,{w,h,size:3,cy:0,aa,buffers,
     props:x===null?null:{unit:1,f:[0,1,2],out:[
      x-.4,0,-.4,255,12,27, x+.4,0,-.4,255,12,27, x,0,.4,255,12,27
     ]}
    })
    const expected=frame(),pixels=frame(buffers)
    frames++
    paint(ctx,pixels,buffers)
    assert.deepEqual(canvas,expected)
    assert.deepEqual(pixels,expected)
    if(x===.35)assert.ok(canvas.some(Boolean))
   }
  }
  assert.ok(uploaded>0&&uploaded<frames*w*h)
 }
})

test('scanlines preserve front-facing colour, depth and half-covered edges',()=>{
 // At zero tilt, (+.435,-.9) points directly at the camera.
 const point=(x,z,depth,r,g,b)=>[.9*x+.435*depth,.435*x-.9*depth,z,r,g,b]
 function centre(aa,points){
  const out=points.flat(),f=points.map((_,i)=>i)
  const pixels=render(null,{w:11,h:11,size:11,cy:0,aa,props:{unit:1,out,f}})
  const start=(5*11+5)*4
  return Array.from(pixels.slice(start,start+4))
 }
 const coloured=[point(-3,-3,1,240,0,0),point(3,-3,1,0,240,0),point(0,3,1,0,0,240)]
 const behind=[point(-4,-4,0,0,0,0),point(4,-4,0,0,0,0),point(0,4,0,0,0,0)]
 assert.deepEqual(centre(1,[...coloured,...behind]),[60,60,120,255])
 const edge=(x,z)=>point(x,z,0,100,40,252)
 assert.deepEqual(centre(2,[edge(-4,-4),edge(0,-4),edge(0,4)]),[100,40,252,128])
})
