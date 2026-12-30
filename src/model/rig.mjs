// The character faces +Z. X is the avatar's left, Y points up.
import * as T from 'three'
import {outline} from './long-hair.mjs'
import {hairRows,hairName,hairOffset} from './dynamics.mjs'
export const METRES=.00145
export function rig(model){
  const order=[], bones={}, points={}
  function joint(key,parent,x,y,z){
    const b=new T.Bone()
    b.name=key
    b.position.set(x,y,z).multiplyScalar(METRES)
    points[key]=b.position.clone()
    if(parent)b.position.sub(points[parent])
    ;(bones[parent]||model).add(b)
    bones[key]=b
    order.push(b)
  }
  joint('Root',null,0,0,0)
  joint('Hips','Root',0,625,0)
  joint('Spine','Hips',0,720,0)
  joint('Chest','Spine',0,827,0)
  joint('Neck','Chest',0,921,0)
  joint('Head','Neck',0,966,0)
  for(const [s,D] of [[1,'L'],[-1,'R']]){
    joint('UpperArm'+D,'Chest',88*s,875,0)
    joint('Forearm'+D,'UpperArm'+D,119*s,740,-5)
    joint('Hand'+D,'Forearm'+D,150*s,586,4)
    joint('Thigh'+D,'Hips',46*s,625,0)
    joint('Shin'+D,'Thigh'+D,53*s,366,8)
    joint('Foot'+D,'Shin'+D,67*s,64,0)
  }
  for(let i=1;i<hairRows.length;i++)for(const side of [-1,0,1]){
    joint(hairName(i,side),'Head',...hairOffset(i,side).toArray())
  }
  model.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(order)
  const idx=Object.fromEntries(order.map((b,i)=>[b.name,i]))
  const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
  const ids=[],weights=[]
  function vertex(part,[x,y],bone){
    const mix=(a,b,t)=>{
      ids.push(idx[a],idx[b],0,0)
      weights.push(1-t,t,0,0)
    }
    const solid=key=>mix(key,key,0)
    if(bone)return solid(bone)
    switch(part){
      case 'Jacket':
        return y<740?mix('Hips','Spine',smooth(642,740,y)):mix('Spine','Chest',smooth(740,844,y))
      case 'Neck':
        return y<925?mix('Chest','Neck',smooth(894,925,y)):mix('Neck','Head',smooth(925,965,y))
      case 'LongHair': {
        if(y>=hairRows[0])return solid('Head')
        let i=0
        while(i<hairRows.length-2 && y<hairRows[i+1])i++
        const t=Math.min(1,(hairRows[i]-y)/(hairRows[i]-hairRows[i+1]))
        const u=Math.min(1,Math.abs(x)/outline(y).width), side=x>=0?1:-1
        ids.push(idx[hairName(i,0)],idx[hairName(i,side)],idx[hairName(i+1,0)],idx[hairName(i+1,side)])
        weights.push((1-t)*(1-u),(1-t)*u,t*(1-u),t*u)
        return
      }
      default:return solid('Head')
    }
  }
  function bind(mesh){
    const g=mesh.geometry
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    mesh.bind(skeleton)
    mesh.frustumCulled=false
  }
  return {vertex,bind}
}
