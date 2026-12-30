import {project,projectedOffset as vector} from './stage.mjs'

// Local SVG units are centimetres. Project offsets with the same orthographic
// camera as the ground so physical props stay registered during a pan or zoom.
const {sin,cos,PI}=Math
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const at=(x,y,z)=>'translate('+vector(x,y,z).join(' ')+')'
const floor='matrix('+[...vector(1,0),...vector(0,1),0,0].join(' ')+')'
function graphic(api,name,p,w,body,z=.017,layer=0){
 const view=[-w*50,-w*50,w*100,w*100].join(' ')
 return api.put(name,p,w,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" aria-hidden="true">'+body+'</svg>',z,.5,layer)
}
function show(el,visible){if(el.hidden===visible)el.hidden=!visible}
function move(el,transform,opacity=1){
 el.setAttribute('transform',transform)
 el.setAttribute('opacity',clamp(opacity))
}
const turn=a=>' rotate('+a+')'
const scale=a=>' scale('+a+')'

// Cam-space unit coordinates for a deforming mesh. Each box is assembled
// from its exposed faces. The camera in day_maps.py looks from +x,-y,+z.
const coords=pts=>pts.map(v=>vector(...v).map(n=>n.toFixed(2)).join(',')).join(' ')
const poly=(el,points)=>el.setAttribute('points',coords(points))
const face=(points,color)=>'<polygon fill="'+color+'" points="'+coords(points)+'"/>'
const surface=(a,b,c,d,h)=>[[a,c,h],[b,c,h],[b,d,h],[a,d,h]]
const front=(x0,x1,y,z0,z1)=>[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]]
const end=(x,y0,y1,z0,z1)=>[[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]]
function barrier(api){
 const colors=['#df6646','#efe5c5']
 const shade=graphic(api,'barrier shadow',[-4.2,4.535],3.2,
   '<polygon fill="#75553c" opacity=".16"/>').querySelector('polygon')
 const arm=graphic(api,'gate',[-4.2,4.535],3.2,
  '<polygon fill="#a0513a"/>'+
  Array.from({length:7},(_,i)=>'<polygon/><polygon fill="'+colors[i%2]+'"/>').join('')+
  face(end(10,-9,9,-11,11),'#395465')+
  face(end(10.1,-4,4,-6,6),'#ebb262'),.797).querySelectorAll('polygon')
 // Both displays are on the approaching post, in front of the actor.
 const lights=graphic(api,'scanner lights',[-4.2,3.04],1,
  face(front(-16,16,-21,-11,11),'#e95e4b')+
  face(end(29,-10,10,0,13),'#ef7650'),.729,4).querySelectorAll('polygon')
 const card=graphic(api,'scan',[-4.2,3.04],2.8,
  face(front(-25,25,-16,-2,0),'#638896')+face(end(25,-16,16,-2,0),'#7797a3')+
  face(surface(-25,25,-16,16,0),'#fff6dd')+face(surface(-25,25,9,16,0),'#548cac')+
  face(surface(-21,-8,-11,5,0),'#e9ad66')+face(surface(-4,19,0,4,0),'#59889a')+
  face(surface(-4,13,-8,-5,0),'#95b8bd'),1.147,4)
 card.hidden=true
 let opened=false,last=-1,signal=false
 function lift(f,on){
  if(signal!==on){
   signal=on
   lights[0].setAttribute('fill',on?'#74f5ca':'#e95e4b')
   lights[1].setAttribute('fill',on?'#4ae0bd':'#ef7650')
  }
  if(last===f)return
  last=f
  // A 1.3 m beam swings around its x-axis pin. Its camera-facing
  // surfaces stay visible throughout the entire quarter turn.
  const angle=f*PI*.47,s=sin(angle),c=cos(angle)
  const point=(x,d,h)=>[x,-d*c+h*s,d*s+h*c]
  poly(arm[0],[point(-6,129,-7),point(6,129,-7),point(6,129,7),point(-6,129,7)])
  // Once the far end passes the camera ray the underside becomes visible.
  const underside=.9*s>.77*c,h=underside?-7:7
  for(let i=0;i<7;i++){
   const a=i*129/7,b=a+18.65
   const top=arm[1+i*2],side=arm[2+i*2]
   poly(top,[point(-6,a,h),point(6,a,h),point(6,b,h),point(-6,b,h)])
   top.setAttribute('fill',i%2?(underside?'#c8b99f':'#fff8e7'):(underside?'#a44636':'#ed8563'))
   poly(side,[point(6,a,-7),point(6,b,-7),point(6,b,7),point(6,a,7)])
  }
  const d=129*s+78
  poly(shade,[[39,13,0],[51,13,0],[6+.574*d,-129*c+.167*d,0],[-6+.574*d,-129*c+.167*d,0]])
 }
 lift(0,false)
 return (step,t,pos)=>{
  const scanning=step.event==='gate'
  show(card,scanning&&t<.75)
  if(scanning){
   opened=true
   const k=smooth(t/.31)*smooth((.75-t)/.29)
   const [x,y]=vector(59*(1-k),52*(1-k),-10*(1-k)+22*sin(k*PI))
   card.firstElementChild.style.transform='translate('+x/2.8+'%,'+y/2.8+'%) rotate('+(-12*(1-k))+'deg)'
   card.style.opacity=clamp(3*k)
   lift(smooth((t-.32)/.63),t>.31)
  }else if(opened){
   const f=smooth((pos[0]+6.51)/1.38)
   lift(f,f>0)
  }
 }
}

function flag(api){
 // Sew the crest and light band into the same waving surface as the cloth.
 const point=(u,v,t)=>[-130*u,14*u*sin(2*PI*(t-u)),.6-78*v+u*(7*sin(2*PI*(t-u*.61))-.2)]
 const square=(x,y,w,h,c)=>{
  const frames=Array.from({length:25},(_,i)=>coords([[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([a,b])=>point(a,b,i/24))))
  return '<polygon points="'+frames[0]+'" fill="'+c+'">'+(api.reduced?'':'<animate attributeName="points" values="'+frames.join(';')+'" dur="1.37s" repeatCount="indefinite"/>')+'</polygon>'
 }
 let cloth=''
 for(let i=0;i<8;i++){
  cloth+=square(i/8,0,.129,1,['#418b91','#3e9293','#409598','#489ca1','#49a6a7','#479ca2','#449499','#3f8d90'][i])
 }
 cloth+=square(.015,0,.057,1,'#ffedbf')+square(.95,0,.052,1,'#ffedbf')
 cloth+=square(.281,.258,.173,.458,'#ffe19a')+square(.491,.258,.173,.458,'#fff4ce')
 graphic(api,'wind flag',[-1.29,.433],3.2,cloth,2.258)
}
function wind(api){
 flag(api)
 const still=api.reduced
 // Wind and leaves give a clue before playback starts.
 const streaks=[[-26,-10,1.45],[32,12,1.75],[6,31,2.18]].map(([x,y,d],i)=>
  `<g transform="translate(${x} ${y})"><g>
  ${still?'':`<animateTransform attributeName="transform" type="translate" from="54 5" to="-62 -5" dur="${d}s" repeatCount="indefinite"/>
  <animate attributeName="opacity" values="0;1;1;0" dur="${d}s" repeatCount="indefinite"/>`}
  <path d="M-15 0 Q6 -7 37 -2" stroke="#fffdf0" fill="none" stroke-width="3" stroke-linecap="round"/>
  <path d="M-16 -2Q-21 -11 -36 -1Q-28 9 -16 -2" fill="${['#db7139','#efac33','#be6544'][i]}"/>
  </g></g>`).join('')
 graphic(api,'gust',[0,.702],3.4,streaks,.47)
 const note=`<path d="M-19 -23H20V23H-19Z" fill="#fffbee"/>
 <path d="M-12 -10H12 M-12 -1H9 M-12 8H2" stroke="#79a5b4" stroke-width="3"/>`
 const sheets=graphic(api,'notes',[0,-1],6.6,[0,1,2].map(()=>'<g>'+note+'</g>').join('')+
  '<path d="M-28 -8V-30Q-28 -42 -18 -42T-8 -30V-13Q-8 -6 -16 -6T-24 -13V-30" stroke="#705298" stroke-width="5" fill="none"/>',.88,3)
 const pages=sheets.querySelectorAll('g'),clip=sheets.querySelector('svg > path')
 sheets.hidden=true
 // Seed one continuous clock at the gust. A pause to turn or pick up a
 // late clip must not stop the wind or restart the paper animation.
 let age=0,last=null,settled=false
 const land=[[-638,-23],[-676,43],[-487,32]]
 return (step,t)=>{
  if(settled)return
  if(step.event==='scatter'&&!last){
   last=step
   clip.setAttribute('opacity',0)
  }
  show(sheets,!!last||step.event==='wind')
  if(sheets.hidden)return
  if(!last){
   const fade=smooth(t/.12)*smooth((1-t)/.13)
   pages.forEach((page,i)=>move(page,at(-48+i*5,-6,7*fade)+turn(-17+7*i),fade))
   move(clip,at(-45,-6,7*fade)+' translate(16 7) scale(.72)',fade)
   return
  }
  if(last!==step){age+=last.duration;last=step}
  const seconds=age+t*step.duration
  settled=true
  pages.forEach((page,i)=>{
   // Each page fans out, rolls along the wind axis, and descends with
   // zero terminal speed. The final foreshortening matches the paving.
   const u=clamp((seconds-i*.086)/(1.96+.042*i))
   if(u<1)settled=false
   const k=1-(1-u)**1.48,flight=sin(PI*u),landed=smooth((u-.61)/.39)
   const x=-17+(land[i][0]+17)*k
   const y=land[i][1]*k+flight*18*sin(PI*3.2*u+i)
   const h=(1-landed)*(85+flight*(56+18*sin(12*u+i)))
   const roll=(i===1?-1:1)*(212+48*i)*k
   const tilt=(1-landed)*(.66+.32*cos(PI*5*u+i))+.61*landed
   const spin=(i-1)*12+roll+(1-landed)*13*sin(PI*3*u+i)
   const orientation=' scale(1 '+tilt+')'
   move(page,at(x,y,h-85)+orientation+turn(spin),smooth(u/.064))
  })
 }
}

function bookDrop(api){
 // Slot centre (-9.44,4.029,.971) is shared with the Blender return box.
 // Align the cover first. Slide the rigid book behind the wall by clipping
 // each face at the slot plane, so the spine and title keep their proportions.
 const book=graphic(api,'return',[-9.44,4.029],3.4,
  ['#335178','#ffefd5','#416486','#5b8db6','#395880','#ffe6a9','#ffefcd'].map(color=>
   '<polygon fill="'+color+'"/>').join(''),.971,3)
 const [edge,pages,side,cover,spine,title,line]=book.querySelectorAll('polygon')
 book.hidden=true
 return ({event},t)=>{
  show(book,event==='return'&&t<.98)
  if(book.hidden)return
  const k=smooth(t/.55),u=1-k,feed=64*smooth((t-.55)/.43)
  const angle=.29*u,c=cos(angle),s=sin(angle)
  function pin(el,pts){
   poly(el,pts.map(([x,y,z])=>[
    77*u+x*c-y*s,
    Math.min(0,-31*u+x*s+y*c+feed),
    4*u+30*sin(PI*k)+z+.22*y*u
   ]))
  }
  pin(edge,front(-26,26,-64,-4,4))
  pin(pages,front(-20,25,-64,-2.5,2.5))
  pin(side,end(26,-64,0,-4,4))
  pin(cover,surface(-26,26,-64,0,4))
  pin(spine,surface(-26,-19,-64,0,4))
  pin(title,surface(-11,17,-36,-18,4))
  pin(line,surface(-7,13,-43,-40,4))
  book.style.opacity=smooth(t/.105)*smooth((.98-t)/.048)
 }
}

function spill(api){
 const coffee=graphic(api,'coffee',[4.45,1.02],3.2,`
  <g transform="${floor}">
   <clipPath id="coffee-area"><rect x="-96" y="-72" width="192" height="144"/></clipPath>
   <g clip-path="url(#coffee-area)">
    <path fill="#a7694c"
      d="M75 10 Q46 4 32 29 C23 53 0 50 -14 40 C-27 32 -58 52 -64 27
      C-69 6 -32 13 -43 -9 C-50 -26 -39 -46 -14 -38 C7 -34 12 -60 34 -41 C49 -26 25 -20 48 -9Q72 -3 75 10"/>
    <circle r="8" cx="-60" cy="-22" fill="#ae7052"/><circle r="5" cx="-51" cy="-40" fill="#915537"/>
    <ellipse rx="11" ry="6" cx="45" cy="42" fill="#ae7052"/>
   </g>
  </g>
`)
 const towel=graphic(api,'wipe',[4.45,1.02],3.4,`<g><g transform="${floor}">
  <rect x="-45" y="-24" width="90" height="52" rx="9" fill="#388a9d"/>
  <rect x="-45" y="-18" width="90" height="52" rx="8" fill="#74d9db"/>
  <path fill="#fff7d6" d="M-34 -18H-25V34H-34ZM-20 -18H-16V34H-20Z"/>
 </g></g>`,.06,0)
 const cloth=towel.querySelector('g'),edge=coffee.querySelector('rect')
 towel.hidden=true
 let cleaned=false
 return (step,t)=>{
  show(towel,step.event==='wipe')
  if(towel.hidden){
   if(cleaned){edge.setAttribute('y',72);cleaned=false}
   return
  }
  cleaned=true
  // Sweep from the near edge to the far edge, leaving the cleared rows dry.
  const f=clamp((t-.13)/.73),x=-39*cos(PI*5*f),y=-52+111*f
  const reach=smooth(t/.15)*smooth((1-t)/.14)
  move(cloth,at(x*reach,-89+(y+89)*reach,23*(1-reach))+turn(7*sin(f*PI*5)),reach)
  edge.setAttribute('y',-72+144*f)
 }
}

function heat(api){
 // Sun marks are inlaid in the asphalt. A ripple of warm air curls
 // upward from each one, including while the player is still planning.
 for(const [x,y,delay] of [[-2.53,-5.45,0],[-.7,-3.49,.61]]){
  const waves=[-1,0,1].map(i=>{
   const start=-delay-.23*(i+1)
   const rise=api.reduced?'':`<animateTransform attributeName="transform" type="translate" values="0 3;3 -11;-1 -25" dur="1.54s" begin="${start}s" repeatCount="indefinite"/>
   <animate attributeName="opacity" values=".23;.98;.85;.23" dur="1.54s" begin="${start}s" repeatCount="indefinite"/>`
   return `<g transform="translate(${i*21} ${i?0:-9})"><path d="M0 0C-19 -20 17 -23 0 -45" stroke="${i?'#f08047':'#ea6243'}" stroke-width="7" fill="none" stroke-linecap="round">${rise}</path></g>`
  }).join('')
  graphic(api,'heat',[x,y],1.9,waves,.40)
 }
}

function music(api){
 heat(api)
 const ink=['#9964ca','#ef7366','#5587b9']
 const note='<path d="M-4 9V-20L17 -13V-4L3 -10V11Q3 23 -12 23C-27 23 -26 6 -4 9Z"/>'
 graphic(api,'busking',[-2.28,5.25],2.91,[0,1].map(i=>
  '<g fill="'+ink[i]+'" transform="translate('+(i?56:-53)+' -12) scale(.81)">'+
  (api.reduced?'':'<animateTransform attributeName="transform" type="translate" additive="sum" from="0 19" to="13 -53" dur="1.9s" begin="-'+(.31+i*.95)+'s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="1.9s" begin="-'+(.31+i*.95)+'s" repeatCount="indefinite"/>')+note+'</g>').join(''),1.97)
 const pulse=graphic(api,'music',[0,0],3.7,'<g>'+note+'</g><g>'+note+'</g><g>'+note+'</g>')
 pulse.hidden=true
 const notes=pulse.querySelectorAll('g')
 let across=false
 return (step,t,pos)=>{
  if(step.event==='rhythm')across=true
  if(across&&step.next&&step.next[0]!==-.7)across=false
  show(pulse,step.event==='beat'||step.event==='listen'||step.event==='rhythm'||(across&&step.next!=null))
  if(pulse.hidden)return
  const [x,y]=project(pos)
  pulse.style.left=x+'%';pulse.style.top=y+'%'
  notes.forEach((el,i)=>{
   const u=clamp(t*1.3-i*.15),sign=i===1?-1:1
   move(el,'translate('+sign*((i===2?48:69)+21*u)+' '+(-85-i*10-48*u)+')'+turn(sign*18)+scale(.8),sin(PI*u))
   el.setAttribute('fill',ink[(i+(across?1:0))%3])
  })
 }
}

export function day(api){
 const effects=api.id==='library'?[barrier(api),wind(api),bookDrop(api)]:
               api.id==='studio'?[spill(api),music(api)]:[]
 return (step,t,pos)=>{
  if(!step)return
  for(const animate of effects)animate(step,t,pos)
 }
}
