// Keep the puzzle trace independent from animation timing. A pickup reached
// at a run can be carried into the next stride, without an idle pose.
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const delta=(a,b)=>((b-a+540)%360)-180
export function performanceSteps(input){
 const out=[]
 for(let i=0;i<input.length;i++){
  const s=input[i],last=out.at(-1)
  if(s.collect&&!s.event&&last?.next){
   const j=i+1+(input[i+1]?.type==='turn'?1:0)
   const move=input[j]
   if(move?.next&&Math.abs(delta(last.face,move.face))<=91){
    const show=move.duration>.55&&input[i-2]?.type!=='notice'
    if(j>i+1)out.push({...input[i+1]})
    out.push({...move,item:s.item,take:s.take,ring:s.ring,speech:show?s.speech:undefined})
    i=j
    continue
   }
  }
  // Round corners while moving, except sharp reversals and scripted poses.
  out.push({...s})
 }
 for(let i=1;i<out.length-1;i++){
  const a=out[i-1],s=out[i],b=out[i+1]
  if(s.type!=='turn'||!a.next||!b.next||a.type!==b.type||a.held||a.park||b.park)continue
  const yaw=delta(a.face,b.face)
  if(Math.abs(yaw)>91)continue
  a.exit=yaw*.5;b.entry=yaw*.5
  out.splice(i--,1)
 }
 for(let i=0;i<out.length;i++){
  const s=out[i]
  if(!s.next)continue
  const prev=out[i-1],after=out[i+1]
  const ramp=s.type==='walk'?.16:.14
  const link=prev?.next&&prev.type===s.type
  s.offset=link?prev.offset+prev.dist:0
  s.rise=link?0:Math.min(ramp,s.duration*.39)
  s.fall=after?.next&&after.type===s.type?0:Math.min(ramp,s.duration*.39)
  s.duration+=(s.rise+s.fall)*.5
 }
 return out
}
// Integrate the same eased velocity envelope that blends the rig. This keeps
// the stride phase tied to actual travel through short stops and corners.
export function movement(s,t){
 const a=s.rise,b=s.fall,elapsed=t*s.duration,left=(1-t)*s.duration
 const integral=x=>x*x*x*(1-x*.5)
 const full=s.duration-(a+b)*.5
 let distance=elapsed-a*.5,weight=1
 if(elapsed<a){
  distance=a*integral(elapsed/a);weight=smooth(elapsed/a)
 }else if(left<b){
  distance=full-b*integral(left/b);weight=smooth(left/b)
 }
 const f=Math.max(0,Math.min(1,distance/full))
 const angle=s.face-(s.entry||0)*(1-smooth(elapsed/.145))+(s.exit||0)*(1-smooth(left/.145))
 return {f,weight,angle}
}
