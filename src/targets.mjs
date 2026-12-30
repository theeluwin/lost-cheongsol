// Work in screen coordinates so a fingertip can miss the road in any zoom.
// The nearest centre wins in overlaps, including occupied places for a swap.
export function closestSlot(rects,x,y,touch=false,previous=-1){
 let best=Infinity,pick=-1
 for(const [i,r] of rects.entries()){
  const dx=x-r.left-r.width/2,dy=y-r.top-r.height/2
  const radius=Math.max(touch?56:47,r.width*1.21)
  const d=Math.hypot(dx,dy)
  if(d>radius)continue
  const score=d-(previous===i?Math.min(5,r.width*.07):0)
  if(score<best){pick=i;best=score}
 }
 return pick
}
