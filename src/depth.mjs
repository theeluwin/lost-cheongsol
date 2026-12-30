import {projectedOffset} from './stage.mjs'

// Paint on the road, then depth-sort things standing on it, then the
// close-up effects. Projection excludes height, jump and sprite size.
export const layers={surface:0,tracks:10,mark:20,front:30000,detail:31000}
export function groundLayer([x,y],bias=0){
 const depth=projectedOffset(x,y)[1]+bias
 return Math.max(1000,Math.min(20000,10000+Math.round(500*depth)))
}
export function setDepth(el,pos,bias=0){
 const next=String(groundLayer(pos,bias))
 if(el.style.zIndex!==next)el.style.zIndex=next
}
