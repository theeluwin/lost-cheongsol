// Alternate poses for the four shots in the photo booth.
export function pose(model,t,single=false){
 const part=single?1:Math.min(3,Math.floor(4*t))
 const w=Math.min(1,t*10,(1-t)*10)
 const d=part%2===0?-1:1
 const saved=[]
 function rotate(name,x,y,z){
  const b=model.getObjectByName(name)
  saved.push([b,b.quaternion.clone()])
  b.rotateX(x*w);b.rotateY(y*w);b.rotateZ(z*w)
 }
 rotate('Head',-.14,d*.18,d*.21)
 rotate('Spine',0,-d*.16,-d*.1)
 for(const sign of [1,-1]){
  const s=sign===1?'L':'R',up=sign===d||part===3
  rotate('UpperArm'+s,-.28,0,sign*(up?1.1:.27))
  rotate('Forearm'+s,up?-.81:-.28,0,sign*(up?1.16:0))
 }
 return ()=>{for(const [b,q] of saved)b.quaternion.copy(q)}
}
