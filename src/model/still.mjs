// Orthographic skinned-mesh renderer based on the Perfect Edge CPU rendering path.
// All inputs except viewport size use original model units.
import {METRES} from './cheongsol.mjs'
const {max,min,floor,ceil,abs,cos,sin,PI}=Math
const srgb=Uint8Array.from({length:8193},(_,i)=>{
  const c=i/8192
  return Math.round(255*(c<.0031308?c*12.92:1.055*c**(1/2.4)-.055))
})
const encode=x=>srgb[min(8192,max(0,(x*8192+.5)|0))]
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
const cache=new WeakMap()
function layer(mesh){
  const g=mesh.geometry,a=g.attributes
  let l=cache.get(mesh)
  if(!l){
    const N=a.position.count,modes=new Uint8Array(N)
    for(const r of mesh.userData.ranges){
      const mode=({Eyes:0,Face:1,Neck:2,Crown:3,LongHair:3,Hair:3,Braid:3,Horns:3,Heart:0,
        Jacket:4,Sleeves:4,Hands:2,Legs:2,Shorts:5,Feet:2})[r.name]??5
      modes.fill(mode,r.first,r.first+r.vertices)
    }
    l={p:new Float32Array(N*3),n:new Float32Array(N*3),c:a.color.array,
        f:g.index.array,out:new Float32Array(N*6),modes}
    cache.set(mesh,l)
  }
  const ps=a.position.array,ns=a.normal.array,ids=a.skinIndex.array,ws=a.skinWeight.array
  mesh.skeleton.update()
  const mat=mesh.skeleton.boneMatrices
  for(let i=0,j=0;i<ps.length;i+=3,j+=4){
    const x=ps[i],y=ps[i+1],z=ps[i+2],nx=ns[i],ny=ns[i+1],nz=ns[i+2]
    let X=0,Y=0,Z=0,Nx=0,Ny=0,Nz=0
    for(let k=j;k<j+4;k++){
      const w=ws[k],o=ids[k]*16
      if(!w)continue
      X+=w*(mat[o]*x+mat[o+4]*y+mat[o+8]*z+mat[o+12])
      Y+=w*(mat[o+1]*x+mat[o+5]*y+mat[o+9]*z+mat[o+13])
      Z+=w*(mat[o+2]*x+mat[o+6]*y+mat[o+10]*z+mat[o+14])
      Nx+=w*(mat[o]*nx+mat[o+4]*ny+mat[o+8]*nz)
      Ny+=w*(mat[o+1]*nx+mat[o+5]*ny+mat[o+9]*nz)
      Nz+=w*(mat[o+2]*nx+mat[o+6]*ny+mat[o+10]*nz)
    }
    l.p[i]=X;l.p[i+1]=Y;l.p[i+2]=Z
    l.n[i]=Nx;l.n[i+1]=Ny;l.n[i+2]=Nz
  }
  return l
}
function project(l,w,h,scale,yaw,tilt,cy,soft,bounds,aa){
  const {p,n,c,out,modes}=l
  const ct=cos(tilt),st=sin(tilt),ca=cos(yaw),sa=sin(yaw)
  let xmin=w,ymin=h,xmax=0,ymax=0
  for(let i=0,k=0;i<p.length;i+=3,k+=6){
    const mode=modes[i/3]
    const x=p[i]/METRES, y=p[i+1]/METRES-cy,z=p[i+2]/METRES
    const z1=z*ca-x*sa, X=(w-1)*.5+(x*ca+z*sa)*scale,
          Y=(h-1)*.5-(ct*y-st*z1)*scale, Z=st*y+ct*z1
    out[k]=X;out[k+1]=Y;out[k+2]=Z
    xmin=min(xmin,X);xmax=max(xmax,X);ymin=min(ymin,Y);ymax=max(ymax,Y)
    let r=c[i],g=c[i+1],b=c[i+2]
    if(mode===1||mode===3){
      const nx=n[i]*ca+n[i+2]*sa, nz0=n[i+2]*ca-n[i]*sa
      const ny=n[i+1]*ct-st*nz0, nz=n[i+1]*st+ct*nz0
      const key=(-.356*nx+.58*ny+.731*nz)*(nz<0?-1:1)
      const shade=soft?1-smooth((key+.47)/1.4):1-smooth((key+.06)/.24)
      const v=soft?1.046-shade*(mode===1?.19:.37):1-shade*(mode===1?.085:.275)
      r*=v;g*=v+.034*shade;b*=v+.095*shade
    } else if(mode){
      const ny=n[i+1]*ct-st*(n[i+2]*ca-n[i]*sa)
      const nx=n[i]*ca+n[i+2]*sa
      // Connected sleeves and jacket have separate surface normals. A common
      // depth cue keeps their intersections seamless while retaining overlap.
      const shade=soft && mode!==4 ? .060*(.55*nx-.75*ny) : 0
      const depth=(1-smooth((z1+135)/220))*(mode===5?.30:.16)+shade
      r*=1-depth;g*=1-depth*.82;b*=1-depth*.6
      if(mode===5){
        const near=smooth((z1+90)/228)
        r+=.005*near;g+=.007*near;b+=.013*near
      }
    }
    out[k+3]=encode(r);out[k+4]=encode(g);out[k+5]=encode(b)
  }
  return include(bounds,xmin,ymin,xmax,ymax,w,h,aa)
}
function triangles({out:a,f,modes},w,h,z,rgba){
  for(let i=0;i<f.length;i+=3){
    const A=f[i]*6,B=f[i+1]*6,C=f[i+2]*6
    const ax=a[A],ay=a[A+1],bx=a[B],by=a[B+1],cx=a[C],cy=a[C+1]
    const xB=bx-ax,yB=by-ay,xC=cx-ax,yC=cy-ay,den=xB*yC-xC*yB
    // Open hair panels and props are double-sided.
    if(abs(den)<1e-9||(den>0&&modes&&modes[f[i]]!==3))continue
    const x0=max(0,ceil(min(ax,bx,cx))),x1=min(w-1,floor(max(ax,bx,cx)))
    if(x0>x1)continue
    const y0=max(0,ceil(min(ay,by,cy))),y1=min(h-1,floor(max(ay,by,cy)))
    if(y0>y1)continue

    const inv=1/den,du=yC*inv,dv=-yB*inv,za=a[A+2],zu=a[B+2]-za,zv=a[C+2]-za
    const r0=a[A+3],g0=a[A+4],b0=a[A+5]
    const r1=a[B+3],g1=a[B+4],b1=a[B+5]
    const r2=a[C+3],g2=a[C+4],b2=a[C+5]

    // Sort once and cache the slope of each side. Intersect only larger
    // triangles with each scanline; a small bounding box is already cheap.
    const spans=(x1-x0)*(y1-y0)>30
    let lx=ax,ly=ay,mx=bx,my=by,nx=cx,ny=cy
    let long=0,upper=0,lower=0
    if(spans){
      let t
      if(ly>my){t=lx;lx=mx;mx=t;t=ly;ly=my;my=t}
      if(my>ny){t=mx;mx=nx;nx=t;t=my;my=ny;ny=t}
      if(ly>my){t=lx;lx=mx;mx=t;t=ly;ly=my;my=t}
      long=(nx-lx)/(ny-ly)
      upper=my===ly?0:(mx-lx)/(my-ly)
      lower=my===ny?0:(mx-nx)/(my-ny)
    }
    for(let y=y0;y<=y1;y++){
      let left=x0,right=x1
      if(spans){
        const p=lx+long*(y-ly)
        const q=y<my?lx+upper*(y-ly):my===ny?mx:nx+lower*(y-ny)
        left=max(left,ceil(min(p,q)-1e-7))
        right=min(right,floor(max(p,q)+1e-7))
      }
      let u=(left-ax)*du-(y-ay)*xC*inv
      let v=(left-ax)*dv+(y-ay)*xB*inv
      const last=y*w+right
      for(let idx=y*w+left;idx<=last;idx++,u+=du,v+=dv){
        const t=1-u-v
        if(u< -1e-7||v< -1e-7||t< -1e-7)continue
        const depth=za+zu*u+zv*v
        if(depth<=z[idx])continue
        z[idx]=depth
        const r=r0*t+r1*u+r2*v+.5
        const g=g0*t+g1*u+g2*v+.5
        const b=b0*t+b1*u+b2*v+.5
        rgba[idx]=0xff000000|(b<<16)|(g<<8)|r
      }
    }
  }
}

// Resolve four samples in one pass. Use alpha-weighted colour at the boundary
// so antialiased hair and skin keep their own colour on any road.
function resolve2x(src,w,out,{left,right,top,bottom}){
  for(let y=top;y<bottom;y++){
    let j=4*y*w+2*left,i=4*(y*w+left)
    for(let x=left;x<right;x++,j+=2,i+=4){
      const a=src[j],b=src[j+1],c=src[j+2*w],d=src[j+2*w+1]
      if(!(a|b|c|d))continue
      if((a&b&c&d)>>>24===255){
        out[i]=((a&255)+(b&255)+(c&255)+(d&255))*.25
        out[i+1]=((a>>>8&255)+(b>>>8&255)+(c>>>8&255)+(d>>>8&255))*.25
        out[i+2]=((a>>>16&255)+(b>>>16&255)+(c>>>16&255)+(d>>>16&255))*.25
        out[i+3]=255
      }else{
        const A=a>>>24,B=b>>>24,C=c>>>24,D=d>>>24,t=A+B+C+D
        out[i]=((a&255)*A+(b&255)*B+(c&255)*C+(d&255)*D)/t
        out[i+1]=((a>>>8&255)*A+(b>>>8&255)*B+(c>>>8&255)*C+(d>>>8&255)*D)/t
        out[i+2]=((a>>>16&255)*A+(b>>>16&255)*B+(c>>>16&255)*C+(d>>>16&255)*D)/t
        out[i+3]=t*.25
      }
    }
  }
  return out
}
// Track a half-open rectangle in output pixels. Clear only samples written
// last frame and upload the union so the previous silhouette disappears.
function include(box,x0,y0,x1,y1,w,h,aa){
  if(x0>x1||y0>y1||x0>=w||y0>=h||x1<0||y1<0)return false
  box.left=min(box.left,max(0,floor(x0/aa)))
  box.top=min(box.top,max(0,floor(y0/aa)))
  box.right=max(box.right,min(w/aa,ceil((ceil(x1)+1)/aa)))
  box.bottom=max(box.bottom,min(h/aa,ceil((ceil(y1)+1)/aa)))
  return true
}
function clear(z,rgba,width,aa,{left,right,top,bottom}){
  const len=(right-left)*aa
  for(let y=top*aa;y<bottom*aa;y++){
    const start=y*width+left*aa
    z.fill(-1e9,start,start+len)
    rgba.fill(0,start,start+len)
  }
}
// The matching canvas must be blank when the render buffers are resized.
export function paint(ctx,image,{dirty:{left,top,right,bottom}}){
  if(right>left&&bottom>top)ctx.putImageData(image,0,0,left,top,right-left,bottom-top)
}
export function render(model,{w,h,yaw=0,tilt=0,cy=960,size=410,soft=false,aa=2,props=null,buffers={}}){
  const W=w*aa,H=h*aa
  // Game canvases consume the frame immediately. Reuse their backing arrays;
  // callers that keep rendered frames simply omit the buffers parameter.
  const previous=buffers.width===w&&buffers.height===h?buffers.bounds:null
  if(!previous||buffers.aa!==aa){
    buffers.width=w;buffers.height=h;buffers.aa=aa
    buffers.z=new Float32Array(W*H).fill(-1e9)
    buffers.rgba=new Uint32Array(W*H)
    buffers.raw=new Uint8ClampedArray(buffers.rgba.buffer)
  }else clear(buffers.z,buffers.rgba,W,aa,previous)
  const {z,rgba}=buffers
  const bounds=buffers.bounds={left:w,right:0,top:h,bottom:0}
  model?.updateMatrixWorld(true)
  for(const item of model?.children||[]){
    if(!item.isSkinnedMesh||!item.visible)continue
    const l=layer(item)
    if(project(l,W,H,H/size,yaw*PI/180,tilt*PI/180,cy,soft,bounds,aa)){
      triangles(l,W,H,z,rgba)
    }
  }
  // Share depth with the skinned body. The stage uses X/Y on the ground,
  // Z up; vertices in props are metres relative to the character's feet.
  if(props){
    const {out,f,unit}=props
    const c=Math.cos(tilt*PI/180),s=Math.sin(tilt*PI/180),a=.900/Math.hypot(.9,.435),b=.435/Math.hypot(.9,.435)
    const px=H/(size*unit)
    let x0=W,x1=0,y0=H,y1=0
    for(let i=0;i<out.length;i+=6){
      const x=out[i],y=out[i+1],h=out[i+2]-cy*unit,d=b*x-a*y
      out[i]=(W-1)*.5+(a*x+b*y)*px
      out[i+1]=(H-1)*.5+(d*s-h*c)*px
      out[i+2]=(h*s+d*c)/unit
      x0=min(x0,out[i]);x1=max(x1,out[i])
      y0=min(y0,out[i+1]);y1=max(y1,out[i+1])
    }
    if(include(bounds,x0,y0,x1,y1,W,H,aa))triangles({out,f},W,H,z,rgba)
  }
  const dirty=buffers.dirty={...bounds}
  if(previous){
    dirty.left=min(previous.left,bounds.left)
    dirty.top=min(previous.top,bounds.top)
    dirty.right=max(previous.right,bounds.right)
    dirty.bottom=max(previous.bottom,bounds.bottom)
  }
  if(aa===1)return buffers.raw
  if(buffers.out?.length!==4*w*h)buffers.out=new Uint8ClampedArray(4*w*h)
  const out=buffers.out
  out.fill(0)
  if(aa===2)return resolve2x(rgba,w,out,bounds)
  for(let j=0,offset=0;j<h;j++){
    for(let i=0;i<w;i++,offset+=4){
      let r=0,g=0,b=0,c=0
      for(let a=0;a<aa;a++){
        const k=(j*aa+a)*W+i*aa
        for(let l=k;l<k+aa;l++){
          const rgb=rgba[l]
          if(!rgb)continue
          const weight=rgb>>>24
          r+=(rgb&255)*weight;g+=(rgb>>>8&255)*weight;b+=(rgb>>>16&255)*weight;c+=weight
        }
      }
      if(c){
        out[offset]=r/c;out[offset+1]=g/c;out[offset+2]=b/c;out[offset+3]=c/(aa*aa)
      }
    }
  }
  return out
}
