import {project,projectedOffset as vec} from './stage.mjs'
import {setDepth} from './depth.mjs'
import {stages,story} from './content.mjs'
import puppyArt from './dog.svg'

const map=stages.home,points=story.home.points
const at=i=>map.slots[i].p
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
const arc=t=>Math.max(0,4*t*(1-t))
const set=(el,p,z=.017)=>{
 const [x,y]=project(p,z)
 el.style.left=x+'%';el.style.top=y+'%'
}
const svg=content=>'<svg viewBox="0 0 100 100">'+content+'</svg>'
const marks=svg('<g fill="#ffda78"><path d="M48 45 41 4Q50 0 59 4L52 45Z"/><path d="M34 56 6 36Q8 29 15 26L40 50Z"/><path d="M65 56 60 50 85 24Q92 29 94 35Z"/></g>')

function crossings(put,reduced){
 // Same world axes as the road. Extrude down in Z, never along a road.
 const bridges=[13,14].map(spot=>{
  const north=spot===13
  const centre=north?[-4,4.32]:[-7,2.3]
  const x=north?24:93,y=north?93:24
  const board=(i)=>{
   const face=(hue,xyz)=>'<polygon fill="'+hue+'" points="'+xyz.map(p=>vec(...p).join(',')).join(' ')+'"/>'
   const floor=[...vec(1,0,0),...vec(0,1,0),0,0]
   const top=face(i===1?'#f9c880':'#e9aa63',[[-x,-y,0],[x,-y,0],[x,y,0],[-x,y,0]])
   const end=face('#945639',[[x,-y,0],[x,y,0],[x,y,-12],[x,-y,-12]])
   const side=face('#b97348',[[-x,-y,0],[x,-y,0],[x,-y,-12],[-x,-y,-12]])
   return '<g>'+side+end+top+'<g transform="matrix('+floor.join(' ')+') rotate('+(north?90:0)+')"><path fill="#ca874e" d="M-61 -12H20V-9H-61ZM27 8H69V11H27Z"/><g fill="#895242"><circle cx="-79" r="4"/><circle cx="79" r="4"/></g></g></g>'
  }
  const box=put('bridge',centre,3,'<svg viewBox="-150 -150 300 300">'+[0,1,2].map(board).join('')+'</svg>',.095)
  box.hidden=true
  return (t)=>{
   box.hidden=false
   for(const [i,g] of Array.from(box.firstElementChild.children).entries()){
    const u=ease((t-.175*i)/.57)
    const start=blend(at(spot),centre,.31),offset=(i-1)*51
    const a=reduced?0:1-u
    const x=(start[0]-centre[0])*100*a+(north?offset*(1-a):0)
    const y=(start[1]-centre[1])*100*a+(north?0:-offset*(1-a))
    const z=reduced?0:(67+10*i)*a+21*arc(u)
    g.setAttribute('transform','translate('+vec(x,y,z).join(' ')+')')
    g.setAttribute('opacity',ease(t*8))
   }
  }
 })
 return (spot,t)=>bridges[spot-13](t)
}

// Orthographic crops of home.webp. Each depth is a root on the ground.
// The yard image contains three separated strips at different distances.
function garden(put){
 const rows=[]
 function foliage(name,p,x,y,w,h,clip){
  const el=put('foliage-'+name,p,1,'<img alt="" src="home-'+name+'.webp" draggable="false">',0,0,1)
  const style=el.style
  style.transform='none'
  style.left=x/42+'%'
  style.top=y/29.82+'%'
  style.width=w/42+'%'
  style.aspectRatio=w+'/'+h
  if(clip)style.clipPath=clip
  rows.push(el)
 }
 foliage('bed',[-.68,.2],1839,1342,393,249)
 foliage('porch',[-5.71,5.57],1661,924,204,156)
 foliage('yard',[-10.97,5.62],925,702,592,614,'inset(0 0 68% 0)')
 foliage('yard',[-8.24,3.93],925,702,592,614,'inset(32% 0 36% 0)')
 foliage('yard',[-8.62,.41],925,702,592,614,'inset(64% 0 0 0)')
 foliage('nest',[-5.63,.72],1390,1177,292,229)
 foliage('reeds',[-5.73,-.18],1371,1306,196,92)
 function illuminate(k){
  for(const el of rows)el.style.filter=k>=1?'none':'brightness('+(.49+.51*k)+') saturate('+(1.26-.26*k)+')'
 }
 illuminate(0)
 return illuminate
}

const nest=[-5.95,.09],meet=[-4.37,1.23],junction=points.junction
const dogStart=points.dog
function dogAndBall(put,icon,reduced){
 const dog=put('dog',dogStart,1.48,puppyArt,.017,.88,1)
 const puppy=dog.firstElementChild
 dog.style.filter='brightness(.54) saturate(.76)'
 const woof=put('woof',dogStart,1.13,marks,1.06,.5,3)
 const toy=put('rolling-ball',dogStart,1.23,icon('ball'),.017,.83,1)
 toy.style.width='var(--token)'
 const board=dog.parentNode
 toy.hidden=woof.hidden=true
 function puppyStep(p,progress,strides,state,right){
  set(dog,p)
  setDepth(dog,p)
  if(puppy.dataset.state!==state)puppy.dataset.state=state
  const h=reduced?0:Math.sin(Math.PI*progress*strides)**2
  puppy.style.transform='translateY('+(-7*h)+'%) scaleX('+(right?1:-1)+')'
 }
 return (event,spot,t)=>{
  if(event==='light'){
   const k=ease(t*1.25)
   dog.style.filter='brightness('+(.54+.34*k)+') saturate('+(.76+.19*k)+')'
  }
  if(event==='toss'){
   toy.hidden=false
   // Bounce on the road clear of Munchi, then roll to the paw prints.
   const u=Math.min(1,t/.73),v=Math.max(0,(t-.73)/.27)
   const p=blend(blend([-4.24,2.09],[-4,-3.14],u),at(spot),1-(1-v)**1.4)
   set(toy,p,.017+1.06*(1-u)+.49*arc(u)+.12*arc(v))
   setDepth(toy,p)
   toy.firstElementChild.style.rotate=(360*t)+'deg'
  }
  if(event==='call'){
   puppyStep(dogStart,0,0,'alert',true)
   puppy.querySelector('.pup-head').style.transform='rotate('+(-10*arc(t))+'deg)'
  }
  if(event==='bark'){
   const u=ease((t-.08)/.36)
   const p=blend(dogStart,[-5.63,-.76],u)
   puppyStep(p,u,2,t<.48?'bark':'',true)
   set(woof,[p[0]+.45,p[1]],1.04)
   woof.hidden=t>.63
   woof.style.opacity=String(arc(t/.33)+arc((t-.29)/.33))
  }
  if(event!=='fetch')return
  const yard=spot===10,source=at(spot)
  // The snout reaches the ball first, then nudges it into a short roll.
  const first=yard?[source[0]+.89,source[1]+.04]:[source[0]+.09,source[1]+.68]
  const end=yard?[-8.71,-2.1]:[-4,-5.7]
  const stop=yard?[end[0]+.94,end[1]]:[end[0]+.08,end[1]+.73]
  const run=ease((t-.045)/.35),chase=ease((t-.45)/.52)
  const p=blend(blend(dogStart,first,run),stop,chase)
  puppyStep(p,run*.4+chase*.6,5,t>.91?'sniff':'run',!yard)
  if(t<.38)return
  if(toy.hidden){
   const slot=board.querySelector('.slot[data-item="ball"]')
   if(slot)slot.hidden=true
   toy.hidden=false
  }
  const d=Math.min(1,(t-.38)/.49),roll=1-(1-d)**2
  const ball=blend(source,end,roll)
  set(toy,ball,.017+.11*arc(roll))
  setDepth(toy,ball)
  toy.firstElementChild.style.rotate=(-roll*193)+'deg'
 }
}

export function night({put,icon,reduced}){
 // Fade the masked, dim copy of the map on pickup, preserving the porch,
 // stall and lanterns. A smaller pool then accompanies the flame itself.
 const shade=put('night-shade',[0,0],map.width,'<img alt="" draggable="false" src="home.webp">',.62)
 shade.style.aspectRatio='100/71'
 const illuminate=garden(put)
 const bridge=crossings(put,reduced)
 const dog=dogAndBall(put,icon,reduced)
 put('fireflies',points.glow,4,svg('<g fill="#ffef91"><circle cx="12" cy="44" r="1.8"/><circle cx="28" cy="54" r="1.15"/><circle cx="39" cy="40" r="1.5"/><circle cx="62" cy="51" r="1.6"/><circle cx="85" cy="45" r="1.35"/></g>'),.59)
 const pup=put('munchi',nest,1.19,icon('munchi'),.017,.89,1)
 const body=pup.firstElementChild
 const burs=put('burrs',nest,1.19,svg('<g fill="#cb7835"><path d="M62 16l5 4 5-4 1 6 6 3-5 4-1 6-6-3-6 3v-6l-5-4 5-3Z"/><circle cx="86" cy="44" r="6"/><circle cx="75" cy="61" r="5"/></g>'),.017,.89,1)
 const comb=put('brush',meet,.38,icon('brush'),.89,.5,3)
 const key=put('unlock',[-9.6,6.96],.76,icon('key'),.89,.5,3)
 const bell=put('chime',[-4.58,2.22],.7,icon('bell'),1.03,.5,3)
 const ears=put('ears',nest,.97,marks,1.18,.5,3)
 const cue=put('bell-sound',nest,1.97,svg('<path fill="none" stroke="#ffeb9a" stroke-width="5" stroke-linecap="round" d="M23 66Q10 50 23 34M12 74Q-6 50 12 26M77 66Q90 50 77 34M88 74Q106 50 88 26"/>'),.7,.5,3)
 ears.hidden=cue.hidden=comb.hidden=key.hidden=bell.hidden=true
 const companion=(p,lift=0,side=-1)=>{
  set(pup,p)
  setDepth(pup,p)
  body.style.transform='translateY('+(-100*lift)+'%) scaleX('+side+')'
  if(burs.hidden)return
  set(burs,p,.017+lift*1.19)
  setDepth(burs,p,.005)
  burs.firstElementChild.style.transform='scaleX('+side+')'
 }
 companion(nest)
 let follows=false,north=true
 // Both routes are monotone. Arc length along the road lets the companion
 // travel the same path a body length later, even through pauses and turns.
 function trail(distance){
  const corner=north?4.1:5.9
  // The two axes line up in projection at the bend. Fall back a pace
  // before the corner, then catch up once Cheongsol has turned.
  const delta=distance-corner
  const lag=1.5+1.13*ease((delta+3.2)/3.4)*(1-ease((delta-1.5)/2.6))
  const q=distance-lag,first=Math.min(q,corner),last=Math.max(0,q-corner)
  const turn=ease((q-corner+.38)/.76)
  const x=junction[0]-(north?last:first)-.15*(north?1-turn:turn)
  const y=junction[1]+(north?first:last)
  return {point:[x,y],side:(q<corner)===north?-1:1,q}
 }
 return (step,t,pos)=>{
  const {event,spot}=step
  if(event==='light'){
   illuminate(ease(t*1.25))
   shade.style.opacity=String(1-ease(t*1.25))
   if(t>=.81)shade.hidden=true
  }
  if(event==='ring'){
   if(step.carried){
    bell.hidden=t>.72
    set(bell,[pos[0]-.28,pos[1]-.2],1.06)
    bell.firstElementChild.style.rotate=(22*Math.sin(6*Math.PI*t))+'deg'
   }
   cue.hidden=t>.94
   // A carried bell calls down the lane. Avoid making a brush or key
   // lying on that lane look as if it were the source of the chime.
   set(cue,step.carried?blend(pos,at(spot),.53):at(spot),.59)
   cue.firstElementChild.style.scale=String(.8+.17*Math.sin(5*Math.PI*t))
  }
  if(['call','bark','toss','fetch','light'].includes(event))dog(event,spot,t)
  if(event==='peek'||event==='bark'){
   const alert=event==='peek'?arc(t):arc(t/.49)
   set(ears,nest,1.35+.26*alert)
   ears.hidden=alert<.1
   ears.style.opacity=String(alert)
   if(event==='bark'){
    // The same companion that was visible at planning time now jumps
    // backwards and disappears behind the bushes when the dog barks.
    const k=ease((t-.23)/.52)
    companion(blend(nest,[-6.88,.84],k),reduced?0:.22*arc(k)+.13*alert,1)
    pup.style.opacity=burs.style.opacity=String(1-ease((k-.53)/.44))
   }else companion(nest,reduced?0:.12*alert)
  }
  if(event==='call'){
   set(bell,[-4.58,2.22],1.03)
   bell.hidden=t>.79
   bell.firstElementChild.style.rotate=(23*Math.sin(6*Math.PI*t))+'deg'
   companion(nest,reduced?0:.06*arc(t))
  }
  if(event==='emerge'){
   const u=ease((t-.03)/.92)
   companion(blend(nest,meet,u),reduced?0:.14*arc(u))
  }
  if(event==='groom'){
   comb.hidden=t<.245||t>.768
   const h=Math.cos(2*Math.PI*(t-.28)/.22),s=Math.sin(2*Math.PI*(t-.28)/.22)
   set(comb,[-4.4+.03*s,1.56+.057*s],.77+.086*h)
   comb.firstElementChild.style.transform='rotate('+(-68+14*h)+'deg)'
   burs.style.opacity=String(1-ease((t-.29)/.5))
   if(t>=.80)burs.hidden=true
   body.style.translate='0 '+(2*(1-h))+'%'
  }
  if(event==='follow'){
   const k=ease(t)
   companion(blend(meet,trail(0).point,k),reduced?0:.09*arc(k))
   follows=true
   return
  }
  if(!follows)return
  if(event==='found'){
   north=spot===13
   const k=ease(t)
   const start=trail(0)
   if(!north){
    // Circle the heels before setting off along the other axis.
    const p=blend([-4.15,.8],start.point,k)
    p[1]-=1.04*arc(k)
    companion(p,reduced?0:.045*Math.sin(2*Math.PI*k)**2,k<.72?-1:1)
   }
   return
  }
  if(event==='bridge')bridge(spot,t)
  if(event==='unlock'){
   key.hidden=t>=.98
   key.firstElementChild.style.transform='rotate('+(-34+ease(t)*84)+'deg)'
  }
  const distance=(pos[1]-junction[1])+(junction[0]-pos[0])
  const {point,side,q}=trail(distance)
  const fade=step.next?ease(Math.min(t,1-t)*7):0
  const hops=fade*Math.sin(q*Math.PI/.64)**2
  const joy=step.result==='clear'?arc(t*1.86):0
  companion(point,reduced?0:hops*.075+joy*.19,side)
 }
}
