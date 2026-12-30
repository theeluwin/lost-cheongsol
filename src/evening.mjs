// The SVG props use 100 drawing units per metre, with (0,0) on the road.
// X and Y are the projected Blender ground axes; Z points up.
import {project} from './stage.mjs'
const {PI,sin,cos}=Math
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
const range=(t,a,b)=>ease((t-a)/(b-a))
const pulse=(t,a=.15,b=.83)=>range(t,0,a)*range(t,1,b)
const attr=(el,key,value)=>el.setAttribute(key,value)
const find=(el,id)=>el.querySelector('[data-part="'+id+'"]')
const move=(el,value)=>attr(el,'transform',value)
const alpha=(el,value)=>attr(el,'opacity',value)
const show=(el,on)=>{el.style.visibility=on?'visible':'hidden'}
const group=(id,content)=>`<g data-part="${id}">${content}</g>`
const ground='matrix(.9 .265 .435 -.549 0 0)'
// Printed graphics face the top of the screen. The Y axis is inverted
// relative to Blender so the designs stay legible on horizontal surfaces.
const printPlane='matrix(.9 .265 -.435 .549 0 0)'
const front='matrix(.9 .265 0 .793 0 0)'
const svg=(w,anchor,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-w/2} ${-w*anchor} ${w} ${w}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
function prop(api,name,p,w,anchor,body,z=.017,layer=0){
 return api.put(name,p,w/100,svg(w,anchor,body),z,anchor,layer)
}
const star='<path d="M0 -12L3 -4L12 -4L5 2L7 10L0 6L-7 10L-5 2L-12 -4L-3 -4Z"/>'

// Two low retractable ribbons. The posts are beyond the edges of the
// footpath, leaving the placement points visible on either side of it.
function entry(api,id,x){
 const ribbon=(s)=>`<g transform="scale(${s} 1)">
  ${group('cloth'+s,`<path d="M0 -48Q55 -48 96 -62V-39Q55 -24 0 -24Z" fill="#b3395d"/>
  <path d="M0 -51Q55 -51 96 -65V-47Q55 -33 0 -33Z" fill="#e05b68"/>
  <path d="M0 -38Q55 -38 96 -52" fill="none" stroke="#ffd580" stroke-width="4"/>`)}
 </g>`
 const post=(s)=>`<g transform="translate(${s*88} ${s*25.9})">
  <ellipse cx="6" cy="2" rx="18" ry="9" fill="#692d34" opacity=".18"/>
  <ellipse rx="14" ry="8.5" fill="#503e52"/><ellipse cy="-4" rx="14" ry="8.5" fill="#796170"/>
  <path d="M-6 -57H6V-5Q0 -1 -6 -5Z" fill="#bb7043"/><path d="M-6 -57H1V-3L-6 -5Z" fill="#edaa54"/>
  <rect x="-9" y="-56" width="18" height="13" rx="3" fill="#6a4c63"/>
  <circle cx="0" cy="-59" r="11" fill="#d28547"/><circle cx="-2" cy="-61" r="9" fill="#ffc864"/>
 </g>`
 // Match the pass design to the mint wristband, down to the red patch.
 const el=prop(api,id,[x,2.71],234,.56,`<g transform="${front}">
  ${ribbon(1)}${ribbon(-1)}
  ${group('pass','<rect x="-29" y="-58" width="58" height="38" rx="6" fill="#45b6ab"/><rect x="-16" y="-58" width="32" height="38" fill="#dc5967"/><g transform="translate(0 -39)" fill="#ffe08a">'+star+'</g>')}
 </g>${post(-1)}${post(1)}`)
 const cloth=[find(el,'cloth1'),find(el,'cloth-1')],badge=find(el,'pass')
 return t=>{
  const k=range(t,.23,.9)
  for(const half of cloth)move(half,`translate(${96*k} 0) scale(${1-k} 1)`)
  move(badge,`translate(${96*k} ${-13*k})`)
  alpha(badge,1-range(t,.54,.85))
  attr(badge.firstElementChild,'fill',t>.09?'#95e9cc':'#45b6ab')
 }
}

// Two empty sockets face each other. The cable unrolls and the plug clicks
// into place first, then each piece of tape pins down a stretch of cord.
function wiring(api){
 const lead=prop(api,'lead',[7.93,5],275,.47,`
  <g transform="${ground}">
   <path fill="#32364c" opacity=".18" d="M-21 -128H30V-85H-21Z"/>
   <rect x="-23" y="-124" width="46" height="39" rx="7" fill="#34374d"/>
   <rect x="-23" y="-117" width="46" height="39" rx="7" fill="#575777"/>
   <rect x="-15" y="-99" width="30" height="17" rx="4" fill="#252b46"/>
   <circle data-part="power" cx="0" cy="-108" r="6" fill="#fb7064"/>
   <rect x="-22" y="78" width="44" height="44" rx="6" fill="#383b54"/>
   <rect x="-22" y="82" width="44" height="44" rx="6" fill="#636483"/>
   <rect x="-14" y="85" width="28" height="16" rx="4" fill="#252b46"/>
   <path d="M-7 114H7" stroke="#fecb62" stroke-width="6"/>
   <g data-part="cable" visibility="hidden">
   <path data-part="wire" d="M0 93V93" stroke="#303044" stroke-width="8" fill="none"/>
   ${group('plug',`<path d="M-7 -17V-31M7 -17V-31" stroke="#67445c" stroke-width="6"/>
    <path fill="#c6673e" d="M-14 -20H14V0L6 9H-6L-14 0Z"/>
    <path fill="#ffb955" d="M-14 -16H14V0L6 6H-6L-14 0Z"/>`)}
   </g>
   ${[-42,0,43].map((y,i)=>`<g transform="translate(0 ${y}) rotate(${i===1?6:-5})">
    <g data-part="strip${i}" opacity="0"><rect x="-28" y="-12" width="56" height="24" fill="#373750"/>
    <rect x="-28" y="-9" width="56" height="20" fill="#646886"/></g></g>`).join('')}
  </g>`)
 const cable=find(lead,'cable'),wire=find(lead,'wire'),plug=find(lead,'plug'),lamp=find(lead,'power')
 const strips=[0,1,2].map(i=>find(lead,'strip'+i))
 const roll=api.put('roll',[7.93,5],.69,api.icon('gaffer'),.1,.83,3)
 show(roll,false)
 function draw(k,v){
  attr(cable,'visibility',k>0?'visible':'hidden')
  const y=93-161*k
  attr(wire,'d',`M0 93C${-61*k*(1-v)} ${93-56*k} ${62*k*(1-v)} ${93-103*k} ${5*sin(k*PI)} ${y}`)
  move(plug,`translate(${5*sin(k*PI)} ${y}) rotate(${27*sin(k*PI)}) scale(${range(k,0,.14)})`)
 }
 draw(0,0)
 return {
  power(t){
   const k=range(t,.09,.83)
   draw(k,0)
   attr(lamp,'fill',k>.95?'#6cf6c4':'#fb7064')
  },
  secure(t){
   draw(1,range(t,0,.32))
   strips.forEach((el,i)=>{
    const a=.22+.23*i
    const v=range(t,a,a+.14)
    alpha(el,v);move(el,`scale(${v} 1)`)
   })
   show(roll,t>0&&t<1)
   const s=range(t,.17,.92),reach=range(t,.0,.21)
   const dx=-125+77*reach+82*s,dy=-36+71*reach-76*s
   roll.firstElementChild.style.transform=`translate(${dx}%,${dy}%) rotate(${api.reduced?0:s*220}deg) scale(${pulse(t)})`
  }
 }
}
function sound(api){
 const waves=`<g fill="none" stroke="#ffefae" stroke-width="6">
  <path d="M12 -9Q20 0 12 9"/><path d="M26 -20Q42 0 26 20"/>
  <path d="M39 -30Q64 0 39 30"/></g>`
 const check=prop(api,'voice',[0,0],176,.5,group('audio',waves),.017,3)
 const boxes=[-1,1].map(s=>prop(api,'speaker'+s,[10.48+s*1.874-(s>0 ? .18 : 0),6.17],174,.5,
  `<g transform="scale(-1 1)">${waves}</g>`,1.15,3))
 show(check,false)
 for(const el of boxes)show(el,false)
 function pulseAt(el,t,count,sign=1){
  const k=api.reduced ? .49 : t*count%1
  show(el,t>0&&t<1)
  el.style.opacity=pulse(k,.1,.65)
  el.firstElementChild.style.transform=`scale(${sign*(.64+k*.66)},${.64+k*.66})`
 }
 return {
  check(t,step,pos){
   const angle=step.face*PI/180
   const [x,y]=project(pos,1.54)
   check.style.left=x+'%';check.style.top=y+'%'
   const s=.41*sin(angle)-.22*cos(angle)>0?1:-1
   move(find(check,'audio'),`translate(${s*32} 2)`)
   pulseAt(check,t,2,s)
  },
  clear(t){for(const el of boxes)pulseAt(el,t,4)}
 }
}
function festival(api){
 return {west:entry(api,'west',-7.6),east:entry(api,'east',5.3),...wiring(api),...sound(api)}
}

// Four miniature poses are printed in order on the strip. The stamp mark
// stays on the ticket when the rubber stamp is lifted away.
function portrait(i,printed=false){
 const eyes=i===1||i===3?'<path d="M-8 1L-5 -1L-2 1M2 1L5 -1L8 1" stroke="#373047" fill="none" stroke-width="2.4"/>':
  '<circle cx="-5" r="1.9" fill="#373047"/><circle cx="5" r="1.9" fill="#373047"/>'
 const pose=printed?`translate(${i%2?2:-36} ${i<2?-16:14}) scale(.72)`:`translate(0 ${-60+40*i})`
 return `<g transform="${pose}">
  <rect x="-25" y="-18" width="50" height="36" fill="${['#77b9c9','#ffab97','#9b97c7','#78c9ac'][i]}"/>
  <g data-part="photo${i}" transform="rotate(${[0,-13,10,0][i]})" opacity="${printed?1:0}">
   <path fill="#d85678" d="M-19 12L-15 -7Q0 -22 15 -7L19 12Z"/>
   <path fill="#ffe4a4" d="M-12 14Q0 0 12 14Z"/>
   <circle r="12" fill="#ffdeca"/>
   <path fill="#ed708d" d="M-15 4A15 15 0 1 1 15 4L11 -4H-11Z"/>
   <path fill="#e6f2b1" d="M-6 -4L-2 -14H2L6 -4Z"/>
   <path fill="#fff0bd" d="M-13 -8L-15 -17L-7 -11ZM13 -8L15 -17L7 -11Z"/>
   ${eyes}
  </g></g>`
}
function booth(api){
 const print=prop(api,'strip',[-9.735,6.103],205,.5,
  `<g transform="rotate(-9)"><rect x="-31" y="-85" width="62" height="174" rx="3" fill="#826270"/>
  <rect x="-31" y="-89" width="62" height="174" rx="3" fill="#fff7de"/>
  ${[0,1,2,3].map(i=>portrait(i)).join('')}</g>`,.62,3)
 const photos=[0,1,2,3].map(i=>find(print,'photo'+i))
 const ticket=api.put('ticket',[0,0],1.82,api.icon('ticket'),.72,.5,3)
 // Mount the same four poses on the ticket before stamping the stub.
 const proof=prop(api,'proof',[0,0],182,.5,`<g transform="${printPlane}">
   <rect x="-59" y="-39" width="84" height="76" rx="6" fill="#fff6dd"/>
   ${[0,1,2,3].map(i=>portrait(i,true)).join('')}</g>`,.72,3)
 const seal=prop(api,'seal',[0,0],66,.5,`<g transform="${printPlane}">
   <circle r="18" fill="#ffe8c1" stroke="#b43543" stroke-width="4"/>
   <g transform="scale(1.16)" fill="#bb3447">${star}</g></g>`,.72,3)
 const stamp=api.put('stamp',[0,0],1.15,api.icon('stamp'),.72,98/128,3)
 for(const el of [print,ticket,proof,seal,stamp])show(el,false)
 return {
  photo(t){
   show(print,true)
   const f=range(t,0,.15)
   print.firstElementChild.style.transform=`translateY(${-31*(1-f)}%) scale(${f})`
   print.style.opacity=range(t,1,.83)
   photos.forEach((el,i)=>alpha(el,range(t,.14+.213*i,.225+.213*i)))
  },
  stamp(t,step,p){
   // The ink lands on the right part of the ticket. Both are flat in
   // world space. The stamp body only travels in Z, ending precisely
   // where the paper is when the rubber touches it.
   const paper=pulse(t,.19,.82)
   const pressure=range(t,.33,.553)*range(t,.79,.613)
   const spread=paper*(1-pressure*.035)
   const [x,y]=project([p[0]+1.18,p[1]+.44],.84)
   ticket.style.left=x+'%';ticket.style.top=y+'%'
   const inPlace=range(t,.086,.315)
   proof.style.left=ticket.style.left;proof.style.top=ticket.style.top
   proof.firstElementChild.style.transform=`translate(${-16*(1-inPlace)}%,${-19*(1-inPlace)}%) scale(${spread})`
   proof.style.opacity=inPlace*range(t,1,.85)
   const px=p[0]+1.18+.436*spread,py=p[1]+.44+.014*spread
   const [u,v]=project([px,py],.84)
   seal.style.left=stamp.style.left=u+'%'
   seal.style.top=v+'%'
   stamp.style.top=project([px,py],.84+.85*(1-pressure))[1]+'%'
   show(ticket,t>0&&t<1);show(proof,t>.086&&t<1)
   show(seal,t>.55&&t<1);show(stamp,t>.218&&t<.86)
   // Undo the inventory illustration's -16° cant before laying it flat.
   ticket.firstElementChild.style.transform=`matrix(.9,.265,-.435,.549,0,0) rotate(16deg) scale(${spread})`
   seal.firstElementChild.style.transform=`scale(${spread})`
   stamp.style.opacity=range(t,.218,.33)*range(t,.85,.76)
   seal.style.opacity=ticket.style.opacity=range(t,1,.85)
  }

 }
}

// Ring at the phone's actual position before she changes lanes.
function phoneSignal(api){
 const el=prop(api,'ringer',[0,0],250,.5,[-1,1].map(s=>`<g transform="scale(${s} 1)">
  <path d="M49 -17Q64 -1 55 19M66 -32Q95 -4 77 27" stroke="#e96051" fill="none" stroke-width="7"/>
 </g>`).join(''),.52,3)
 show(el,false)
 return (step,t)=>{
  if(!step.source||api.reduced)return
  show(el,t>0&&t<1)
  const [x,y]=project(step.source,.54)
  el.style.left=x+'%';el.style.top=y+'%'
  el.firstElementChild.style.transform='scale('+(.81+.29*(t*2%1))+')'
  el.style.opacity=pulse(t*2%1)
 }
}

function breeze(api){
 // The odour comes from the fish cake stand and follows the lower road.
 const trails=prop(api,'scent',[8.52,1.15],437,.5,`
  ${[0,1,2].map(i=>group('curl'+i,`<path d="M55 4C13 -14 -28 19 -44 0C-60 -19 -20 -28 -24 -10" fill="none" stroke="#fff1bc" stroke-width="6"/>`)).join('')}`,.93)
 const curls=[0,1,2].map(i=>find(trails,'curl'+i))
 const fan=api.put('breeze',[5.6,1.15],1.03,api.icon('fan'),1.03,.83,3)
 fan.firstElementChild.style.transformOrigin='50% 83%'
 show(fan,false)
 let blown=false
 function draw(t,amount,distance){
  const wind=range(amount,0,.86)
  trails.style.opacity=String((1-wind)*distance)
  curls.forEach((el,i)=>{
   const f=(t*.57+i/3)%1,x=165-339*f+wind*296
   const y=x*.22+9*sin(f*PI*2)+10*(i-1)-32*wind
   move(el,`translate(${x} ${y}) scale(${.76+.18*i})`)
   alpha(el,pulse(f,.14,.8)*.84)
  })
 }
 draw(.77,0,.69)
 return {
  frame(t,step,pos){
   if(!blown&&step.event!=='fan'){
    const visible=range(pos[0],2.81,5.4)
    if(!api.reduced&&visible>0)draw(t,0,.69+.31*visible)
   }
  },
  fan(t,step){
   blown=true;show(fan,t>0&&t<1)
   // Place the fan in the road-facing hand on either approach.
   const heading=step.face*PI/180,s=cos(heading)>0?1:-1
   const x=s*27.4*cos(heading),y=-s*16.72*sin(heading)
   const swing=sin(t*PI*(api.reduced?2:6))
   fan.firstElementChild.style.transform=`translate(${x}%,${y}%) rotate(${72+swing*18}deg) scale(${pulse(t)})`
   draw(t,t,1)
  }
 }
}

// A charcoal brazier at the front of the dining room. Screen-space circles
// on the tabletop use the same foreshortening as the pavement.
function barbecue(api){
 const grate=Array.from({length:9},(_,i)=>{
  const y=(i-4)*7.5,x=Math.sqrt(55**2-(y/.61)**2)
  return `<path d="M${-x} ${y}H${x}" stroke="#78616c" stroke-width="2.8"/>`
 }).join('')
 const strip=i=>`<g transform="rotate(16) translate(0 ${i*24-12})">
  <g data-part="meat${i}">
   <rect x="-35" y="-7" width="70" height="18" rx="7" fill="#732f3d"/>
   <rect data-part="pork${i}" x="-35" y="-10" width="70" height="17" rx="7" fill="#f17d69"/>
   <path data-part="fat${i}" d="M-30 -3Q-13 -7 4 -3T29 -4" stroke="#ffdba8" stroke-width="4" fill="none"/>
  </g></g>`
 const pincers=s=>`<g data-part="arm${s}">
   <path d="M0 0H98" stroke="#474e6b" stroke-width="10"/>
   <path d="M0 0H98" stroke="#bac4d0" stroke-width="6"/>
   <path d="M14 0H61" stroke="#d75648" stroke-width="11"/>
   <rect x="77" y="-6" width="26" height="12" rx="4" fill="#8699b2"/>
  </g>`
 const el=prop(api,'grill',[6.55,6.27],254,.78,`
  <ellipse cy="2" rx="70" ry="33" fill="#152140" opacity=".2"/>
  <path d="M-39 0V-44M39 0V-43M0 24V-34" stroke="#34324a" stroke-width="12"/>
  <path d="M-66 -69V-46A66 39 0 0 0 66 -46V-69Z" fill="#9e3e45"/>
  <path d="M-66 -69V-46A66 39 0 0 0 20 -9V-69Z" fill="#c15249"/>
  <g transform="translate(0 -68)">
   <ellipse rx="67" ry="40" fill="#c8b5a8"/><ellipse rx="59" ry="35" fill="#383349"/>
   ${grate}${strip(0)}${strip(1)}
   <path d="M36 -20L46 -8M44 -17L49 -10" stroke="#9dbb73" stroke-width="6"/>
   <path d="M-42 3L-33 18M-49 3L-38 18" stroke="#c6cf83" stroke-width="6"/>
   ${group('smoke','<path d="M-22 -25q-12 -11 -2 -22t-2 -24M9 -29q-12 -11 -1 -22t-2 -24" fill="none" stroke="#ffedc7" stroke-width="5"/>')}
   <g data-part="tongs" opacity="0">${pincers(-1)}${pincers(1)}<circle r="8" fill="#42465e"/></g>
  </g>`,.017,3)
 const steam=find(el,'smoke'),tongs=find(el,'tongs')
 alpha(steam,.68)
 function cook(i,burnt=false){
  attr(find(el,'pork'+i),'fill',burnt?'#563542':'#b9693f')
  attr(find(el,'fat'+i),'stroke',burnt?'#7a4952':'#eda458')
 }
 return {
  grill(t){
   const i=t<.5?0:1,k=(2*t)%1
   const lift=pulse(k,.37,.71),pinch=pulse(k,.19,.82)
   const x=range(k,.29,.68)
   alpha(tongs,pulse(t,.1,.9))
   // Keep the pivot in the palm while the jaws meet the moving slice.
   const dx=43-8*lift,dy=37+(i*24-12)-39*lift
   const angle=Math.atan2(dy,dx)*180/PI
   move(tongs,`translate(-43 -37) rotate(${angle}) scale(${Math.hypot(dx,dy)/95} .76)`)
   for(const s of [-1,1])move(find(el,'arm'+s),`rotate(${s*(15-10*pinch)})`)
   if(t>=.5){move(find(el,'meat0'),'scale(1 -1)');cook(0)}
   if(t>=.75)cook(1)
   if(t<.5&&k>.5)cook(0)
   move(find(el,'meat'+i),`translate(0 ${-39*lift}) scale(1 ${1-2*x})`)
   if(t>=1)move(find(el,'meat1'),'scale(1 -1)')
   alpha(steam,.25+.48*lift)
   move(steam,`translate(0 ${-16*lift})`)
  },
  burnt(t){
   cook(0,true);cook(1,true)
   attr(steam.firstElementChild,'stroke','#574253')
   move(steam,`translate(0 ${-29*t}) scale(${1+.37*t})`)
   alpha(steam,.9-.65*t)
  }
 }
}

export function evening(api){
 const effects=api.id==='festival'?festival(api):{...booth(api),...breeze(api),...barbecue(api)}
 const signal=api.id==='harbor'?phoneSignal(api):null
 let last=null,handler,seconds=0
 return (step,t,pos)=>{
  if(!step)return
  if(last!==step){
   if(last)seconds+=last.duration
   last=step
   handler=effects[step.event||step.result]
  }
  effects.frame?.(seconds+t*step.duration,step,pos)
  signal?.(step,t)
  handler?.(t,step,pos)
 }
}
