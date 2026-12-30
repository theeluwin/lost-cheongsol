import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bounds,layout,follow,pivot,zoomRange} from '../src/camera.mjs'
import {project,projectedOffset,projectionWidth,W,H} from '../src/stage.mjs'
import {places} from '../src/places.mjs'
import {groundLayer,layers,setDepth} from '../src/depth.mjs'

test('all six maps keep targets above the dock and neighboring slots tappable',t=>{
 const initial=W
 t.after(()=>projectionWidth(initial))
 for(const [w,h,top,bottom,portrait] of [[320,568,0,88,true],[390,844,0,103,true],
  [844,390,0,82,false],[740,510,0,85,false],[768,1024,0,144,true],[1363,936,0,133,false]]){
  const g=layout(w,h,top,bottom,portrait)
  assert.ok(bounds(g,w,h,1).every(x=>x>0))
  assert.equal(g.x,w/2)
  assert.ok(g.y-g.width*.32>=top)
  assert.ok(g.y+g.width*.32<=h-bottom)
  for(const {slots,width} of places)for(const {p} of slots){
   projectionWidth(width)
   const [u,v]=project(p)
   const x=g.x+(u-50)*g.width*.01,y=g.y+(v-50)*g.width*.0071
   assert.ok(x>20 && x<w-20)
   assert.ok(y>40 && y<h-bottom-20)
   for(const other of slots){
    if(other.p===p)continue
    const [a,b]=project(other.p),dx=(a-u)*g.width*.01,dy=(b-v)*g.width*.0071
    // Check the center of every target against the other touch ellipses.
    const rx=width>21?Math.max(17,g.width*.03):Math.max(21,g.width*.03225)
    const ry=width>21?Math.max(16,g.width*.0235):Math.max(20,g.width*.026)
    assert.ok((dx/rx)**2+(dy/ry)**2>1)
   }
  }
 }
})

test('zoom holds its anchor and tracking keeps each junction on screen',t=>{
 const initial=W
 t.after(()=>projectionWidth(initial))
 for(const [w,h,portrait] of [[390,844,true],[844,390,false],[1366,900,false]]){
  const g=layout(w,h,0,100,portrait)
  for(const {width,slots} of places){
   projectionWidth(width)
   for(const {p} of slots){
    const [u,v]=project(p)
    const x=(u-50)*.01*g.width,y=(v-50)*.0071*g.width
    for(const zoom of [1.3,1.65,2.02,2.6]){
     const [ax,ay]=pivot(x,y,0,0,zoom)
     assert.ok(Math.hypot(x*zoom+ax-x,y*zoom+ay-y)<1e-7)
     const [dx,dy]=follow(g,[u,v],zoom)
     assert.ok(Math.abs(x*zoom+dx)<=w*.27)
     assert.ok(Math.abs(y*zoom+dy)<=g.usable*.21)
    }
   }
  }
 }
})

test('native pixels cap zoom, with headroom for dragging or pinching',()=>{
 for(const {width,id} of places){
  const webp=readFileSync(new URL('../public/'+id+'.webp',import.meta.url))
  assert.equal(webp.toString('ascii',8,16),'WEBPVP8X',id)
  // Extended WebP stores canvas dimensions minus one as 24-bit integers.
  const pixels=webp.readUIntLE(24,3)+1
  assert.equal(webp.readUIntLE(27,3)+1,Math.round(pixels*.71))
  for(const [w,h,ratio] of [[390,844,3],[1366,768,1],[1440,900,2],[1920,1080,2],[2560,1440,2],[3840,2160,1]]){
   const g=layout(w,h,0,110,w<h)
   const {base,max,width:rendered}=zoomRange(g,width,w<h,pixels,ratio)
   assert.ok(base>=1&&base<=max)
   assert.ok(rendered*max*ratio<=pixels+.01)
  }
 }
})

test('board and prop offsets in centimetres match the ground plane and vertical scale',()=>{
 const initial=W
 try{
  for(const scene of places){
   projectionWidth(scene.width)
   const a=project([2,-1],0)
   for(const [x,y,z] of [[93,24,12],[-24,93,0],[0,0,100]]){
    const b=project([2+x/100,-1+y/100],z/100)
    const [px,py]=projectedOffset(x,y,z)
    assert.ok(Math.abs(px-(b[0]-a[0])*W)<1e-8)
    assert.ok(Math.abs(py-(b[1]-a[1])*H)<1e-8)
   }
  }
 }finally{projectionWidth(initial)}
})

test('floor paint, ground objects and effects sort independently of zoom',()=>{
 const water=groundLayer(places[0].water)
 assert.ok(layers.tracks<layers.mark&&layers.mark<water)
 const node={style:{}}
 for(const {slots} of places)for(const {p} of slots){
  setDepth(node,p)
  assert.equal(+node.style.zIndex,groundLayer(p))
  assert.ok(groundLayer([p[0],p[1]+.1])<groundLayer(p))
  assert.ok(groundLayer([p[0]+.1,p[1]])>groundLayer(p))
  assert.ok(groundLayer(p)>layers.mark&&groundLayer(p)<layers.front)
 }
})
