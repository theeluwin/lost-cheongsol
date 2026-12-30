// One skinned mesh, one matte vertex-colour material.
import * as T from 'three'
import {body} from './body.mjs'
import {longHair,columns,crownY,split} from './long-hair.mjs'
import {bakeHair} from './dynamics.mjs'
import {METRES,rig} from './rig.mjs'
import {createClips} from './motion.mjs'
export {METRES}
export const palette={
  skin:'#ffdcc9', eyes:'#232138', rose:'#ec6c89', indigo:'#414773',
  pink:'#f6839b', shadow:'#d95878', mint:'#e3edaf', tie:'#9bab6c',
  horn:'#ffdbb3', cream:'#fffdf5', butter:'#ffe5b1', coral:'#ed9290',
  denim:'#6696bd', cuff:'#90b5d1'
}
const {sin,cos,PI,abs,max,min,sqrt}=Math, tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,x){
  const t=min(1,max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const V=a=>new T.Vector3(...a)
function section(path, t){
  const n=path.length-1, f=t*n, i=min(n-1,Math.floor(f)), u=f-i
  const a=path[max(0,i-1)], b=path[i], c=path[i+1], d=path[min(n,i+2)]
  return b.map((x,j)=>x+.5*u*(c[j]-a[j]+u*(2*a[j]-5*x+4*c[j]-d[j]+u*(3*(x-c[j])+d[j]-a[j]))))
}

// One material with vertex colours. Keep named ranges for inspection.
function tools(root) {
  const fabric = new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,side:T.DoubleSide})
  fabric.name='Matte'
  const pos=[],index=[],colors=[],ranges=[]
  const skin=rig(root)
  const col=new T.Color()
  function vertex(p,c) {
    pos.push(...p)
    col.set(c).toArray(colors,colors.length)
  }
  let first=0, start=0
  function finish(name,bone){
    const end=pos.length/3
    for(let k=first;k<end;k++)skin.vertex(name,pos.slice(3*k,3*k+3),bone)
    if(ranges.at(-1)?.name===name){
      const last=ranges.at(-1)
      last.count+=index.length-start
      last.vertices+=end-first
    }else ranges.push({name,start,count:index.length-start,first,vertices:end-first})
    first=end
    start=index.length
  }
  function build(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(index)
    g.computeVertexNormals()
    // Adjacent skinning regions use separate vertices. Share the normal
    // field at the crown seam and across the upper sleeve of the jacket.
    const normal=g.attributes.normal,base=new T.Vector3(),axis=new T.Vector3()
    for(const {name,first,vertices} of ranges){
      if(!['Crown','LongHair','Sleeves','Jacket'].includes(name))continue
      for(let i=first;i<first+vertices;i++){
        const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2]
        if(name==='Crown'||name==='LongHair'){
          if(Math.abs(y-crownY)>.001)continue
          const r2=(x/94)**2+((z+4)/96)**2
          if(Math.abs(r2-1)>.0001)continue
          axis.set(x/(94*94),0,(z+4)/(96*96)).normalize()
        }else{
          const blend=smooth(798,858,y)*smooth(30,62,Math.abs(x))
          if(!blend)continue
          base.fromBufferAttribute(normal,i)
          const side=Math.sign(x)*Math.max(0,Math.abs(x)-68)
          axis.set(side,Math.max(0,y-860),1.26*z).normalize()
          if(axis.lengthSq()<.01)continue
          axis.lerp(base,1-blend).normalize()
        }
        normal.setXYZ(i,axis.x,axis.y,axis.z)
      }
    }
    g.scale(METRES,METRES,METRES)
    const obj=new T.SkinnedMesh(g,fabric)
    obj.name='BodyMesh'
    obj.userData.ranges=ranges
    root.add(obj)
    skin.bind(obj)
  }
  // Connect corresponding ring samples. Surfaces run top to bottom.
  function grid(n,m,point,color,{wrap=false,reverse=false,caps=false}={}){
    const start=pos.length/3, stride=wrap?n:n+1
    function tri(a,b,c){if(reverse)index.push(a,c,b); else index.push(a,b,c)}
    for(let j=0;j<=m;j++){
      for(let i=0;i<stride;i++){
        const u=i/n,v=j/m, q=point(u,v,i,j)
        vertex(q,typeof color==='function'?color(u,v,q,i,j):color)
        if(!j||(!wrap&&i===n))continue
        const a=start+(j-1)*stride+i, b=a-i+(i+1)%stride
        tri(a,a+stride,b);tri(b,a+stride,b+stride)
      }
    }
    if(wrap&&caps)for(let i=1;i<n-1;i++){
      const end=start+m*n
      tri(start,start+i,start+i+1)
      tri(end,end+i+1,end+i)
    }
  }
  // Ring profile [y, x, z, horizontal radius, depth, lateral tilt, frontal tilt].
  function loft(path,color,n=24,shape=null,steps=1) {
    grid(n,(path.length-1)*steps,(u,v,i,j)=>{
      const row=steps===1?path[j]:section(path,v)
      const [y,x,z,a,b,k=0,l=0]=row, h=sin(tau*u), d=cos(tau*u)
      const q=[x+a*h,y+k*h+l*d,z+b*d]
      return shape?shape(q,h,d,row,v):q
    },color,{wrap:true,caps:true})
  }
  function ball([x,y,z],a,b,d,color,n=16,m=10,shape=null){
    grid(n,m,(u,v)=>{
      const t=mix(.014,PI-.014,v)
      const q=[x+a*sin(tau*u)*sin(t),y+b*cos(t),z+d*cos(tau*u)*sin(t)]
      return shape?shape(q):q
    },color,{wrap:true,caps:true})
  }
  function cord(path,radius,color,n=10,m=0,closed=false){
    const curve=new T.CatmullRomCurve3(path.map(V),closed)
    m=m||Math.max(path.length-1,5)*3
    const f=curve.computeFrenetFrames(m,closed)
    const spine=curve.getSpacedPoints(m)
    grid(n,m,(u,v,i,j)=>{
      const r=typeof radius==='function'?radius(v):radius
      return spine[j].clone().addScaledVector(f.normals[j],r*cos(tau*u))
        .addScaledVector(f.binormals[j],r*sin(tau*u)).toArray()
    },color,{wrap:true,reverse:true,caps:!closed})
  }
  return {grid,loft,ball,cord,finish,build}
}

function head({ball,grid,finish},p){
  // Original face ellipsoid, eye centres and oval dimensions.
  ball([0,1019,6],76,80,75,p.skin,32,16)
  for(const s of [-1,1])ball([75*s,1000,4],12,16,12,p.skin)
  finish('Face')
  const front=(x,y)=>6+75*sqrt(max(0,1-(x/76)**2-((y-1019)/80)**2))
  for(const s of [-1,1]){
    grid(16,8,(u,v)=>{
      const t=(.5-v)*(PI-.02), a=u*tau
      const x=s*29+6.25*cos(t)*sin(a)
      const y=1007+11*sin(t)
      return [x,y,front(x,y)+.82+1.77*cos(t)*cos(a)]
    },p.eyes,{wrap:true,caps:true})
  }
  finish('Eyes')
}
function hair({grid,loft,ball,cord,finish},p){
  const rx=94, ry=98, rz=96, cy=crownY, cz=-4
  const edge=(a)=>{
    const x=abs(a)
    return 1028+7*smooth(.08,0,x)+2*smooth(.2,.33,x)+2*smooth(.41,.35,x)
            -3*smooth(.39,.52,x)+4*smooth(.56,.84,x)+5*smooth(.86,split,x)
  }
  // Bangs: colour boundaries follow the crown meridians.
  const stripes=[
    [-split,-.765,p.rose],[-.765,-.646,p.indigo],
    [-.646,-.345,p.rose],[-.345,.345,p.mint],[.345,.646,p.rose],
    [.646,.765,p.indigo],[.765,split,p.rose]
  ]
  for(const [a0,a1,color] of stripes) {
    const N=Math.ceil((a1-a0)*15)
    const surface=(u,v,i,j)=>{
      const a=mix(a0,a1,u), t=min(1,j/13), lip=j<=13?0:[2,6,17][j-14]
      const phi=a+.078*sin(PI*t)*sin(a*PI/split)
      const arc=mix(.0001,Math.acos((edge(a)-cy)/ry),t)
      const r=sin(arc)
      return [(rx*r-lip)*sin(phi),cy+ry*cos(arc)+lip*.23,cz+(rz*r-lip)*cos(phi)]
    }
    grid(N,4,surface,p.rose)
    grid(N,12,(u,v,i,j)=>surface(u,v,i,j+4),color)
  }
  const n=columns
  grid(n,13,(u,v)=>{
    const a=mix(split,tau-split,u),t=mix(.0001,PI/2,v)
    return [rx*sin(t)*sin(a),cy+ry*cos(t),cz+rz*sin(t)*cos(a)]
  },p.rose)
  finish('Crown')
  longHair({grid,finish},p)
  // Temple locks follow the cheek in two simple arcs.
  for(const s of [-1,1]){
    const path=[[1101,51,35,5,5],[1081,69,38,11,10],[1052,77,46,14,14],
      [1023,77,47,14,13],[999,74,50,12,12],[981,65,55,10,9],
      [972,54,58,6,5],[970,44,57,.65,.6]]
      .map(([y,x,z,a,b])=>[y,x*s,z,a,b])
    loft(path,p.rose,12,null,2)
  }
  finish('Hair')
  // One miniature broom-shaped braid and one band. No individual strands.
  const strand=(t,k)=>{
    const a=1.95*tau*t+k*PI
    return [68+8*sin(t*PI*.95)+6*t+6.2*cos(a),1053-119*t,60+3.7*sin(a)+5*sin(PI*t)-12*smooth(.125,0,t)-9*smooth(.4,1,t)]
  }
  for(let k=0;k<2;k++){
    const path=Array.from({length:23},(_,j)=>strand(j/22,k))
    cord(path,t=>(7.85-1.8*t)*(.84+.16*smooth(0,.13,t)),k?p.pink:p.shadow,8,35)
  }
  loft([[938,75,57,9,7],[931,75,57,10,8],[912,75,58,15,9],[910,75,58,14,8]],p.rose,14)
  loft([[942,75,56,10,9],[940,75,56,12,11],[931,75,56,12,11],[929,75,56,11,10]],p.tie,14)
  finish('Braid')
  for(const s of [-1,1]){
    const x=63*s
    const path=[[x*.83,1092,14],[x,1107,16],[79*s,1129,19],[84*s,1137,20]]
    cord(path,t=>15.6*(1-t)**.84+.4,p.horn,14,8)
  }
  finish('Horns')
  {
    const pts=Array.from({length:30},(_,i)=>{
      const a=i*tau/30
      const dx=13*sin(a)**3,dy=.8*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))
      const x=-59+dx-.25*dy,y=1051+dy+.25*dx
      const z=max(62,-2+96*sqrt(max(0,1-(x/94)**2-((y-1037)/98)**2)))+.7
      return [x,y,z]
    })
    cord(pts,1.95,p.cream,6,32,true)
    finish('Heart')
  }
}

export function createModel({colors={}}={}){
  const model=new T.Group(),p={...palette,...colors}
  model.name='Cheongsol'
  const api=tools(model)
  head(api,p)
  hair(api,p)
  body(api,p)
  api.build()
  model.animations=createClips(model)
  for(const clip of model.animations)bakeHair(model,clip,METRES)
  return model
}
