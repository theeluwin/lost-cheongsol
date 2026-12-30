import {Color} from 'three'

// The equator matches the crown exactly. The back and the outer edges
// approach straight lines tangent to the crown as the hair falls.
const {PI,cos,sin,min,max,exp}=Math
const lerp=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,x)=>{
  const t=min(1,max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
export const crownY=1037,split=1.04
const heights=[1037,1029,1017,1002,984,967,950,931,912,892,870,848,826,804,782,760,740,720,704,689]
export const columns=48
export function outline(y){
  const d=crownY-y
  const run=d-15*(1-exp(-d/15))
  const width=94+.237*run
  const back=-100-.172*run
  const arc=lerp(PI-split,1.18,smooth(0,146,d))
  const edge=lerp(-4+96*cos(split),-11-.282*d,smooth(0,145,d))
  return {width,back,arc,edge}
}
// Short straight cuts and narrow notches. Each vertex travels down a fixed
// meridian, keeping the long edges straight.
const trim=[4,4,3,2,1,0,3,19,4,6,8,10,12,13,32,11,15,19,23,46,24,27,31,35,39]
const plane=[0,0,0,0,0,0,1,2,-1,-2,-2,-2,-1,0,2,-1,-2,-2,0,2,-1,-2,-2,-1,0]
function hem(k){
  const j=Math.abs(k)
  return trim[j]+(k<0&&j>5?3:0)
}
export function longHair({grid,finish},p){
  const rose=new Color(p.rose),light=new Color(p.pink),deep=new Color(p.shadow)
  const H=heights.length-1,N=columns
  function surface(i,j,inside=0){
    const r=1-2*i/N,at=heights[j]
    const y=at+hem(i-N/2)*smooth(812,689,at)
    const {width,back,arc,edge}=outline(y)
    const a=arc*r,fall=smooth(1028,890,y)
    const x=(width-inside*lerp(12,14,fall))*sin(a)/sin(min(PI/2,arc))
    const k=(1-cos(a))/(1-cos(arc))
    const inner=inside*lerp(12*cos(a),9-6*k,fall)
    return [x,y,lerp(back,edge,k)+inner+plane[Math.abs(i-N/2)]*smooth(986,710,y)]
  }
  const tint=(u,v,q,i)=>{
    const j=Math.abs(i-N/2),t=smooth(1000,760,q[1])
    const amount=(j<=6 ? .015 : j<14 ? .10 : j<19 ? .17 : .29)*t
    return rose.clone().lerp(deep,amount).lerp(light,(j===8||j===15||j===20 ? .26 : 0)*t)
  }
  grid(N,H,(u,v,i,j)=>surface(i,j),tint)
  grid(N,H,(u,v,i,j)=>surface(i,j,1),p.indigo,{reverse:true})
  grid(N,1,(u,v,i)=>surface(i,H,v),p.shadow)
  for(const side of [0,N]){
    grid(1,H,(u,v,i,j)=>surface(side,j,u),p.rose,{reverse:side===N})
  }
  grid(N,8,(u,v)=>{
    const a=(PI-split)*(1-2*u),t=lerp(.001,PI/2,v)
    return [82*sin(t)*sin(a),crownY+86*cos(t),-4-84*sin(t)*cos(a)]
  },p.indigo,{reverse:true})
  finish('LongHair')
}
