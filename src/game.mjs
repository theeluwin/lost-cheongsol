import {items} from './content.mjs'
import {preloadTrack,soundtrack,gulls} from './soundtrack.mjs'
import {performanceSteps,movement} from './playback.mjs'
import {previewTrail} from './guide.mjs'
import {decode,loadAssets} from './assets.mjs'
import {openTitle} from './intro.mjs'
import {closestSlot} from './targets.mjs'
import {makeCamera} from './camera.mjs'
import {places,labels} from './places.mjs'
import {progress} from './progress.mjs'
import {makeActor} from './actor.mjs'
import {makeCat} from './cat.mjs'
import {props} from './props.mjs'
import {projectionWidth,project,place} from './stage.mjs'
const $=id=>document.getElementById(id)
const all=sel=>[...document.querySelectorAll(sel)]
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
let audio
function enableSound(){
 try{
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  if(!audio)audio=new Audio()
  if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{})
  return audio
 }catch{}
}
const save=progress(places.length)
async function start(){
 const player=$('subway')
 const [assets]=await Promise.all([
  loadAssets(places),preloadTrack(player),...[...document.images].map(decode),
  document.fonts.load('800 18px Sol','청솔아, 어디 가?'),document.fonts.ready
 ])
 const playMusic=soundtrack(player,enableSound)
 await openTitle($,reduced,(model,show)=>enter(model,show,assets,playMusic))
 playMusic()
}
start().catch(err=>{
 console.error(err)
 $('intro').hidden=true
 $('loading').className='error'
})

// Brief diegetic cues. The bell uses a decaying, inharmonic upper partial.
// Two different formant sweeps distinguish the puppy from the campus cat.
function sceneSound(audio,event){
 if(!audio)return
 const t=audio.currentTime
 function chirp(delay,a,b,c,duration,volume,type='sine'){
  const start=t+delay,osc=audio.createOscillator(),amp=audio.createGain()
  osc.type=type
  osc.frequency.setValueAtTime(a,start)
  osc.frequency.exponentialRampToValueAtTime(b,start+.28*duration)
  osc.frequency.exponentialRampToValueAtTime(c,start+duration)
  amp.gain.setValueAtTime(.0001,start)
  amp.gain.exponentialRampToValueAtTime(volume,start+.014)
  amp.gain.exponentialRampToValueAtTime(.0001,start+duration)
  osc.connect(amp);amp.connect(audio.destination)
  osc.start(start);osc.stop(start+duration+.01)
 }
 if(event==='gulls')gulls(audio)
 else if(event==='portrait'){
  chirp(.42,1320,510,260,.045,.037,'triangle')
  chirp(.50,820,480,220,.065,.037,'triangle')
 }else if(event==='bark'){
  for(const [start,s] of [[.14,1],[.43,.88]]){
   chirp(start,288*s,578*s,188*s,.245,.064,'triangle')
   chirp(start,772*s,1410*s,390*s,.18,.016)
  }
 }else if(event==='call'||event==='ring'){
  for(const delay of [0,.16]){
   chirp(delay,1460,1460,1450,.53,.032)
   chirp(delay,3360,3360,3340,.25,.009)
  }
 }else if(event==='rhythm'||event==='listen'||event==='beat'){
  chirp(0,808,865,864,.49,.04)
  chirp(.02,1690,1728,1728,.24,.011)
  if(event==='rhythm')chirp(.22,797,855,854,.47,.04)
 }
}

function enter(model,showTitle,assets,playMusic){
const picker=$('picker'),drafts=new Map()
let scene,slots=[],current=-1,inGame=false
const result=$('result'),play=$('play')
let time=0
const dock=$('inventory'),template=dock.querySelector('.item')
while(dock.children.length<Math.max(...places.map(p=>p.tools.length)))dock.append(template.cloneNode(true))
const controls=all('.item'),dots=[],ghost=$('ghost')
let buttons=[],equipped=[],petSide=1,paint=()=>{}
const empty=()=>Array(slots.length).fill(null)
let board=empty(),select=null,target=-1,drag=null,playing=false,route=null
let over=null,pointed=-1,placed=-1
let elapsed=0,index=0,prior=0,activeStep=null,done=false,suppressClick=null
function locate(el,pos,z){
 const [x,y]=project(pos,z)
 el.style.left=x+'%';el.style.top=y+'%'
}
const camera=makeCamera($,()=>{if(!playing&&!drag){clearFocus();renderEdit()}})
const cat=makeCat($('board'),reduced)
const actor=makeActor($,camera,model,cat)
// Both labels are in board coordinates. Compare their boxes when the text
// or pose changes. Allow clearance for the moving pointer and bubble tail.
function fitLabels(){
 const goal=$('goal'),bubble=$('bubble')
 if(!inGame||bubble.hidden){goal.classList.remove('obscured');return}
 // Camera translations are in CSS pixels. Recover the anchor without
 // writing a temporary style and forcing a second layout on every frame.
 const prev=parseFloat(bubble.style.getPropertyValue('--nudge'))||0
 const g=goal.getBoundingClientRect(),b=bubble.getBoundingClientRect()
 const mid=(b.left+b.right)*.5-prev
 const shift=mid<0||mid>innerWidth?0:Math.round(Math.max(12-b.left+prev,Math.min(0,innerWidth-12-b.right+prev)))
 if(shift!==prev)bubble.style.setProperty('--nudge',shift+'px')
 const gap=Math.max(18,g.height*.7)
 goal.classList.toggle('obscured',g.right+4>b.left+shift-prev&&g.left-4<b.right+shift-prev&&g.bottom+gap>b.top&&g.top-gap<b.bottom)
}
window.addEventListener('resize',fitLabels)
let openingTimer
function say(line,step){
 clearTimeout(openingTimer)
 const bubble=$('bubble')
 bubble.hidden=!line
 if(!line)return
 // Keep the object she is looking at visible just below the speech bubble.
 if(step?.tilt&&step.spot!==undefined){
  const [x,y]=project(step.pos),[u,v]=project(slots[step.spot].p)
  const rise=(y-v)*.71
  if(Math.abs(x-u)<12&&rise>0&&rise<6)bubble.style.setProperty('--rise',rise+'cqw')
  else bubble.style.removeProperty('--rise')
 }else bubble.style.removeProperty('--rise')
 bubble.textContent=line
 bubble.classList.remove('pop')
 void bubble.offsetWidth
 bubble.classList.add('pop')
}
function fx(kind){
 if(!audio)return
 const [from,to,dur,vol]=({pick:[600,843,.12,.046],set:[460,780,.16,.063],undo:[550,370,.12,.046],
  go:[485,1020,.23,.052],cat:[775,470,.31,.036],yum:[210,94,.066,.042],win:[600,1380,.37,.047],
  end:[372,243,.22,.046],splash:[1240,440,.21,.034]})[kind]||[410,690,.17,.035]
 const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime
 osc.type=kind==='cat'||kind==='yum'?'triangle':'sine'
 osc.frequency.setValueAtTime(from,t)
 if(kind==='cat')osc.frequency.exponentialRampToValueAtTime(1000,t+.09)
 osc.frequency.exponentialRampToValueAtTime(to,t+dur*.83)
 amp.gain.setValueAtTime(.0001,t)
 amp.gain.exponentialRampToValueAtTime(vol,t+.014)
 amp.gain.exponentialRampToValueAtTime(.0001,t+dur)
 osc.connect(amp);amp.connect(audio.destination);osc.start(t);osc.stop(t+dur+.01)
}
function trail(){
 const hover=drag?.active?target:pointed!==-1?pointed:target
 const item=select||over
 const slot=(hover!==-1||drag?.active&&select)?hover:item?board.indexOf(item):placed
 previewTrail($('tracks'),scene,playing?null:item||board[slot],slot,board)
}
function renderEdit(){
 trail()
 if(!playing&&(select||target!==-1))say(null)
 buttons.forEach(b=>{
  const key=b.dataset.item
  b.classList.toggle('used',board.includes(key))
  b.setAttribute('aria-pressed',select===key)
  b.setAttribute('aria-label',labels[key]+(board.includes(key)?' 배치됨':''))
 })
 dots.forEach((el,i)=>{
  const k=board[i]
  el.classList.toggle('target',target===i);el.classList.toggle('filled',!!k)
  el.setAttribute('aria-label',slots[i].place+' · '+(k?labels[k]:'빈자리'))
  el.setAttribute('aria-pressed',i===target)
  if(el.dataset.item!==(k||'')){
   el.dataset.item=k||''
   const asset=k==='sign'&&['up','down'].includes(slots[i].arrow)?'sign-up':k
   el.classList.toggle('reverse',k==='sign'&&['left','down'].includes(slots[i].arrow))
   const foot=items[k]?.foot??106
   el.style.setProperty('--foot',(-100*foot/128)+'%')
   el.innerHTML=k?'<img alt="" draggable="false" src="'+asset+'.svg">':''
  }
 })
}
function clearFocus(){select=null;target=-1;over=null;pointed=-1;placed=-1}
function setItem(item,i){
 if(!item||playing)return
 const remove=i===-1||board[i]===item
 board=place(board,item,remove?-1:i)
 drafts.set(current,board.slice())
 fx(remove?'undo':'set')
 if(!remove)burst(dots[i],false)
 clearFocus()
 if(!remove)placed=i
 renderEdit()
}
function choose(k){
 if(playing)return
 if(target!==-1)return setItem(k,target)
 placed=-1;select=select===k?null:k;fx(select?'pick':'undo');renderEdit()
}
function chooseDot(i){
 if(playing)return
 if(select)return setItem(select,i)
 if(board[i])return setItem(board[i],-1)
 placed=-1;target=target===i?-1:i;fx('pick');renderEdit()
}
function hoverDot(x,y){
 // Pointer events can be much more frequent than camera updates.
 if(drag.revision!==camera.revision){
  drag.rects=dots.map(el=>el.getBoundingClientRect())
  drag.dock=dock.getBoundingClientRect()
  drag.revision=camera.revision
 }
 const box=drag.dock
 if(y>=box.top&&y<=box.bottom&&x>=box.left&&x<=box.right)return -1
 return closestSlot(drag.rects,x,y,drag.touch,target)
}
function endDrag(){
 if(!drag)return
 ghost.hidden=true
 const {active,el}=drag
 drag=null
 if(!active)return
 select=null;target=-1;over=null;pointed=-1
 renderEdit()
 suppressClick={until:performance.now()+360,button:el}
}
function bind(b,get,click){
 b.addEventListener('click',e=>{
  if(e.detail&&suppressClick?.button===b&&performance.now()<suppressClick.until)return
  enableSound();click()
 })
 b.onpointerdown=e=>{
  const item=get()
  if(playing||!item||e.button||drag)return
  enableSound();b.setPointerCapture(e.pointerId)
  suppressClick=null;drag={el:b,x:e.clientX,y:e.clientY,id:e.pointerId,item,active:false,touch:e.pointerType!=='mouse'}
 }
 b.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const x=e.clientX,y=e.clientY
  if(!drag.active){
   if(Math.hypot(drag.x-x,drag.y-y)<7)return
   drag.active=true;select=drag.item;target=-1;placed=-1
   ghost.innerHTML='<img alt="" src="'+drag.item+'.svg">';ghost.hidden=false
   fx('pick');renderEdit()
  }
  ghost.style.translate=x+'px '+y+'px'
  drag.px=x;drag.py=y
  const t=hoverDot(x,y)
  if(t!==target){target=t;renderEdit()}
 }
 b.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  if(drag.active){
   const t=hoverDot(e.clientX,e.clientY)
   if(t!==-1&&board[t]!==drag.item)setItem(drag.item,t)
   else if(t===-1&&board.includes(drag.item)){
    const box=drag.dock
    if(e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom)setItem(drag.item,-1)
   }
  }
  endDrag()
 }
 b.onpointercancel=b.onlostpointercapture=e=>{if(drag?.id===e.pointerId)endDrag()}
}
controls.forEach(b=>{
 bind(b,()=>b.dataset.item,()=>choose(b.dataset.item))
 b.onpointerenter=e=>{if(!playing&&!drag&&e.pointerType==='mouse'){over=b.dataset.item;trail()}}
 b.onpointerleave=()=>{if(over===b.dataset.item){over=null;trail()}}
 b.onfocus=()=>{if(!playing&&b.matches(':focus-visible')){over=b.dataset.item;trail()}}
 b.onblur=()=>{if(over===b.dataset.item){over=null;trail()}}
})
function stageMenu(){
 const list=$('places')
 list.replaceChildren()
 for(const [i,s] of places.entries()){
  const cleared=save.replay(i),here=current===i,available=save.unlocked(i)
  const b=document.createElement('button')
  b.type='button'
  b.disabled=!available
  b.className='place'+(cleared?' cleared':'')+(here?' here':'')
  if(here)b.setAttribute('aria-current','step')
  const state=cleared?'클리어':here?'진행 중':available?'도전 가능':'잠김'
  b.setAttribute('aria-label',s.name+' · '+state)
  const art=document.createElement('div')
  art.className='picture';art.style.backgroundColor=s.color
  art.append(assets.get('preview/'+s.id+'.webp'))
  const status=document.createElement('span')
  status.className='status'
  if(!cleared&&available)status.textContent=state
  else status.innerHTML='<svg aria-hidden="true"><use href="#i-'+(cleared?'check':'lock')+'"/></svg>'
  art.append(status)
  b.append(art,document.createTextNode(s.name))
  b.onclick=()=>{
   if(!save.unlocked(i))return
   picker.close()
   if(i!==current){fx('set');visit(i)}
  }
  list.append(b)
 }
}
$('mission').onclick=()=>{
 if(done||drag||picker.open)return
 stageMenu();fx('pick');picker.showModal()
}
$('cancel').onclick=()=>picker.close()
picker.addEventListener('click',e=>{
 if(e.target!==picker)return
 const r=picker.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)picker.close()
})
function title(){
 fx('undo')
 if(result.open)result.close()
 if(picker.open)picker.close()
 home()
 inGame=false
 actor.pause()
 showTitle()
}
$('home').onclick=title
$('next').onclick=()=>{
 if(!done||route.result!=='clear')return
 if(current===places.length-1)return title()
 fx('set')
 visit(current+1)
}
function visit(i){
 if(!save.unlocked(i))return
 if(result.open)result.close()
 prior=performance.now()
 inGame=true
 endDrag()
 route=null
 current=i
 scene=places[i];slots=scene.slots
 projectionWidth(scene.width)
 $('board').style.setProperty('--world',scene.width)
 document.title='청솔아, 어디 가? · '+scene.name
 document.body.style.backgroundColor=scene.color
 $('screen').dataset.scene=scene.id
 $('area').setAttribute('aria-label',scene.name)
 $('mission').querySelector('span').textContent=scene.name
 $('flag').textContent=scene.goal
 const previous=$('land'),land=assets.get(scene.id+'.webp')
 land.id='land';land.className='land';land.alt=scene.name
 if(land!==previous)previous.replaceWith(land)
 locate($('goal'),scene.flag,scene.flag[2])

 if(scene.water)locate($('spray'),scene.water,.017)
 buttons=controls.slice(0,scene.tools.length)
 dock.dataset.size=buttons.length
 camera.resize()
 actor.setWater(scene.water)
 controls.forEach((b,i)=>{
  b.querySelector('img')?.remove()
  b.hidden=i>=buttons.length
 })
 buttons.forEach((b,i)=>{
  const k=scene.tools[i]
  b.dataset.item=k
  b.prepend(assets.get(k+'.svg'))
  b.querySelector('span').textContent=labels[k]
 })
 $('points').replaceChildren()
 dots.length=0
 slots.forEach(({p},i)=>{
  const b=document.createElement('button')
  b.className='slot';locate(b,p)
  $('points').append(b);dots.push(b)
  bind(b,()=>board[i],()=>chooseDot(i))
  const preview=()=>{if(!playing&&!drag){pointed=i;trail()}}
  const leave=()=>{if(pointed===i){pointed=-1;trail()}}
  b.onpointerenter=e=>{if(e.pointerType==='mouse')preview()}
  b.onpointerleave=b.onblur=leave
  b.onfocus=()=>{if(b.matches(':focus-visible'))preview()}
 })
 board=drafts.get(i)?.slice()??empty()
 home()
 camera.frame(0,true)
 actor.droplets(time)
 $('board').classList.add('ready')
}
function setPlayback(on){
 if(result.open)result.close()
 playing=on;done=false
 $('board').classList.remove('finished')
 $('board').classList.toggle('playing',on)
 $('hero').classList.remove('seated','wet','joy')
 $('wisp').hidden=true
 $('wisp').classList.remove('aside')
 $('ellipse').style.transform=''
 play.classList.toggle('stopping',on)
 for(const anim of $('avatar').getAnimations())anim.cancel()
 for(const b of buttons)b.disabled=on
 play.querySelector('use').setAttribute('href',on?'#i-stop':'#i-play')
 play.querySelector('span').textContent=on?'중단':'출발'
 for(const [i,b] of dots.entries()){
  b.disabled=on
  b.hidden=on&&(!board[i]||board[i]==='cat')
 }
 const ci=on?board.indexOf('cat'):-1
 const pet=route?.steps.find(s=>s.type==='pet')
 cat.show(ci,slots[ci]?.p,pet?.side)
 petSide=pet?.side??1
 $('hero').style.setProperty('--hand',petSide)
 equipped=[]
 actor.equip(equipped,petSide)
 paint=props($,scene,dots,reduced)
 paint(null,0,scene.start)
 camera.set(on?'run':'edit')
 trail()
}
function home(emptyIt=false){
 endDrag();route=null
 if(emptyIt){board=empty();drafts.delete(current)}
 clearFocus()
 setPlayback(false)
 actor.draw(time,scene.start,scene.start[0]>0?-19:21);say(scene.line);renderEdit();fitLabels()
 // On the two east-side starts a slot lies above the character's head.
 if(scene.start[0]>0)openingTimer=setTimeout(()=>{say(null);fitLabels()},3000)
}
function begin(){
 endDrag();clearFocus();renderEdit()
 enableSound();fx('go')
 route=scene.run(board)
 route.steps=performanceSteps(route.steps)
 setPlayback(true)
 elapsed=0;index=0;activeStep=null;prior=performance.now()
 tick(0)
}
function end(){
 done=true;camera.set('end')
 $('board').classList.add('finished')
 for(const svg of $('board').querySelectorAll('.scenery>svg'))svg.pauseAnimations?.()
 const clear=route.result==='clear'
 result.classList.toggle('clear',clear)
 const last=clear&&current===places.length-1
 $('ending').textContent=last?'청솔이의 하루 끝':route.summary[0]
 $('why').textContent=route.summary[1]
 $('goodnight').hidden=!last
 $('again').querySelector('span').textContent=clear?'다시 하기':'다시 배치'
 $('next').querySelector('span').textContent=last?'홈으로':'다음 장소로'
 $('next').querySelector('use').setAttribute('href',last?'#i-home':'#i-flag')
 $('next').hidden=!clear
 result.showModal()
}
function take(step){
 if(!step.item||step.item==='cat')return
 dots[step.take].hidden=true
 equipped.push(step.item)
 if(step.item==='flame'){
  // Give the ringing bell its own silhouette when its lane is behind
  // the flame. Choose the offset as the light appears, before the turn.
  const wisp=$('wisp'),ring=route.steps.find(s=>s.event==='ring')
  if(ring&&!ring.carried){
   const [x,y]=project(ring.pos),[u,v]=project(slots[ring.spot].p,.59)
   wisp.classList.toggle('aside',Math.hypot(u-x-2.85,(v-y)*.71+4.36)<3.8)
  }
  wisp.hidden=false
 }
 if(step.item==='bell')$('wisp').classList.remove('aside')
}
function tick(dt){
 if(!playing||done)return
 elapsed+=dt
 while(elapsed>=route.steps[index].duration){
  const prev=route.steps[index]
  if(prev!==activeStep){take(prev);if(prev.item)actor.equip(equipped,petSide)}
  paint(prev,1,prev.next??prev.pos)
  if(prev.type==='pet')cat.pat(prev,1)
  if(prev.type==='leave')cat.leave(prev,1)
  elapsed-=prev.duration
  if(++index===route.steps.length)return end()
 }
 const step=route.steps[index]
 const changed=step!==activeStep
 if(changed){
  activeStep=step;say(step.speech,step)
  $('hero').classList.toggle('seated',!!step.seated||step.type==='sit')
  $('hero').classList.toggle('wet',!!step.wet)
  if((step.held&&step.next)||step.wet)fx('splash')
  if(step.meow)fx('cat')
  sceneSound(audio,step.event)
  if(step.ring||['gate','unlock'].includes(step.event))fx('go')
  if(['stamp','secure','photo','bridge','power'].includes(step.event))fx('set')
  if(step.item&&step.item!=='cat'){
   burst(dots[step.take],false)
   take(step)
   actor.equip(equipped,petSide)
   if(step.event!=='beat')fx(['snack','pizza'].includes(step.item)?'yum':'set')
  }
  if(step.result){
   const won=step.result==='clear'
   $('hero').classList.toggle('joy',won)
   if(!step.wet)fx(won?'win':'end')
   if(won){save.clear(current);drafts.delete(current);burst($('hero'),true)}
  }
 }
 const t=elapsed/step.duration
 const motion=step.next?movement(step,t):null
 const pos=motion?step.pos.map((p,i)=>p+(step.next[i]-p)*motion.f):step.pos
 paint(step,t,pos)
 if(step.next){
  actor.draw(time,pos,motion.angle,step.type,step.offset+step.dist*motion.f,step.held?1:0,step.park?'park':'',step.park?Math.max(0,1-(1-t)*step.duration/.20):0,1,motion.weight)
 }else if(step.result==='clear'&&!reduced){
  const f=Math.min(1,elapsed/1.12)
  const air=Math.max(0,1-((f-.395)/.155)**2)
  $('ellipse').style.transform='translate(-50%,-50%) scale('+(1-.22*air)+')'
  actor.draw(time,step.pos,step.face,'',0,0,'hop',f)
 }else if(step.type==='pet'){
  cat.pat(step,t)
  if(elapsed>=.38*step.duration&&elapsed-dt<.38*step.duration)fx('cat')
  actor.draw(time,step.pos,step.face,'',0,0,'pet',t,step.side)
 }else if(step.type==='leave'){
  cat.leave(step,t)
  actor.draw(time,step.pos,step.face)
 }else if(step.pose==='brush'||step.pose==='wipe'){
  actor.draw(time,pos,step.face,'',0,0,'pet',t,step.pose==='brush'?-1:1)
 }else if(step.pose==='photo'||step.pose==='portrait'){
  actor.draw(time,pos,step.face,'',0,0,step.pose,t)
 }else if(step.tilt){
  const k=step.type==='notice'?t*t*(3-2*t):1
  actor.draw(time,step.pos,step.face,'',0,0,'notice',step.tilt*k)
 }else if(step.wet){
  actor.draw(time,step.pos,step.face,'',0,0,'wet',t)
 }else if(step.type==='sit'||step.seated){
  const action=step.nap?'sleep':'sit'
  const progress=step.nap?Math.min(1,t*1.85):step.seated?1:t
  actor.draw(time,step.pos,step.face,'',0,0,action,progress)
 }else{
  const k=t*t*(3-2*t)
  const cover=step.type==='open'?k:step.type==='close'?1-k:0
  actor.draw(time,step.pos,step.type==='turn'?step.from+(step.face-step.from)*k:step.face,'',0,cover,step.park?'park':'',step.park?1:0)
 }
 if(changed)fitLabels()
}
result.oncancel=e=>e.preventDefault()
$('again').onclick=()=>{fx('undo');home(route.result==='clear')}
play.onclick=()=>{
 if(done)return
 if(playing){fx('undo');home()}
 else begin()
}
window.onkeydown=e=>{
 if(!inGame||picker.open||done||e.ctrlKey||e.metaKey||e.altKey||drag)return
 if(e.key==='Escape'){e.preventDefault();if(playing)home();else{clearFocus();renderEdit()}}
 else if(!playing&&/^[1-6]$/.test(e.key)&&buttons[+e.key-1])choose(buttons[+e.key-1].dataset.item)
 else if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'&&!e.repeat){e.preventDefault();play.click()}
}
function burst(el,win){
 if(reduced||!el.animate)return
 const box=el.getBoundingClientRect()
 for(let i=0;i<(win?16:4);i++){
  const spark=document.createElement('div'),phi=Math.random()*Math.PI*2
  const dist=win?Math.min(innerWidth,900)*(.07+Math.random()*.095):18+Math.random()*22
  const x=box.left+box.width/2,y=box.top+box.height/2-(win?45:2)
  spark.style.cssText='position:fixed;z-index:7;pointer-events:none;left:'+x+'px;top:'+y+'px;width:8px;height:'+(win?13:8)+'px;border-radius:'+(win?2:8)+'px;background:'+['#fff7bb','#fd769d','#ffc45e','#fff','#55c7ed'][i%5]
  document.body.append(spark)
  const dx=Math.cos(phi)*dist,dy=Math.sin(phi)*dist
  const anim=spark.animate([{transform:'translate(0,0)'},{transform:'translate('+dx*.75+'px,'+(dy*.6-(win?92:14))+'px) rotate(200deg)',offset:.4,opacity:1},{transform:'translate('+dx+'px,'+(dy+(win?120:0))+'px) rotate(460deg)',opacity:0}],{duration:(win?870:290)+Math.random()*240,easing:'ease-out'})
  anim.onfinish=()=>spark.remove()
 }
}
for(const [x,y,w] of [[-11,45,4],[8,25,3.1],[14,80,4],[31,87,2.2],[54,95,3.7],[70,13,3.4],[83,16,2],[99,24,4],[90,91,3],[114,55,3.5],[-23,80,3],[69,-6,4],[54,117,3.4],[6,-3,2.5]]){
 const ripple=document.createElement('i')
 ripple.style.cssText='left:'+x+'%;top:'+y+'%;--width:'+w+'%;animation-delay:-'+(x+22)/10+'s'
 $('ripples').append(ripple)
}
document.addEventListener('visibilitychange',()=>{prior=performance.now()})
function frame(now){
 const dt=Math.min(.12,Math.max(0,(now-prior)*.001))
 prior=now
 if(!inGame||picker.open){requestAnimationFrame(frame);return}
 if(!reduced&&!done)time+=dt
 tick(dt)
 if(drag?.active)camera.scrollDrag(drag.px,drag.py,dt)
 const moved=camera.frame(dt)
 if(moved&&drag?.active){
  const hot=hoverDot(drag.px,drag.py)
  if(hot!==target){target=hot;renderEdit()}
 }
 if(moved&&!$('bubble').hidden)fitLabels()
 if(!done)actor.droplets(time)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
return ()=>{
 playMusic();fx('pick')
 visit(save.resume())
}
}
