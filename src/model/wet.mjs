// Recoil at the first splash, then lift both hands over the horns.
// Shoulders and wrists swing out first to keep the arms clear of the face.
import {Euler,Quaternion,Vector3} from 'three'
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const rad=Math.PI/180
const rot=(x,y,z)=>new Quaternion().setFromEuler(new Euler(x*rad,y*rad,z*rad,'YXZ'))
const aim=(v,x,y,z)=>new Quaternion().setFromUnitVectors(v.clone().normalize(),new Vector3(x,y,z).normalize())
export function wet(model,t){
 const saved=[]
 function pose(bone,q){
  saved.push([bone,bone.quaternion.clone()])
  bone.quaternion.copy(q)
 }
 const lean=ease(t/.082),settle=ease((t-.078)/.2)
 const recoil=lean-settle
 const shake=Math.sin(t*29)*Math.exp(-4*Math.max(0,t-.28))*settle
 pose(model.getObjectByName('Spine'),rot(-6*recoil-2*settle,0,1.5*shake))
 pose(model.getObjectByName('Head'),rot(-10*recoil+8*settle,shake*5,-3*settle+shake*4))
 for(const s of [-1,1]){
  const side=s===1?'L':'R'
  const upper=model.getObjectByName('UpperArm'+side)
  const fore=model.getObjectByName('Forearm'+side)
  const hand=model.getObjectByName('Hand'+side)
  const k=t-(s<0?.024:0)
  const lift=ease((k-.01)/.095),shield=ease((k-.104)/.153)
  const arc=(v,mid,end)=>new Quaternion().slerp(aim(v,...mid),lift).slerp(aim(v,...end),shield)
  const a=arc(fore.position,[101*s,-38,95],[55*s,119,45])
  const b=arc(hand.position,[-49*s,98,112],[-72*s,141,-21])
  const palm=arc(new Vector3(6*s,-61,2),[s,59,10],[-53*s,25+shake*8,16])
  pose(upper,a)
  pose(fore,a.clone().invert().multiply(b))
  pose(hand,b.invert().multiply(palm))
 }
 return ()=>{for(const [bone,q] of saved)bone.quaternion.copy(q)}
}
