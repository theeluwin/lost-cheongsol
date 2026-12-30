import kitten from '../public/cat.svg'
import {W} from './stage.mjs'
import {setDepth} from './depth.mjs'
import {catPose,ground,waiting} from './cat-path.mjs'
const u=x=>(x*100/W)+'cqw'
const shift=(x,y)=>'translate('+x+' '+y+')'
export function makeCat(board,reduced){
 const cat=document.createElement('div')
 cat.id='kitten'
 cat.setAttribute('aria-hidden','true')
 cat.innerHTML='<div class="shade"></div>'+kitten+'<svg class="heart" viewBox="0 0 24 24"><path d="M12 22 3 13C-4 5 6-2 12 5 18-2 28 5 21 13Z"/></svg>'
 cat.hidden=true
 board.append(cat)
 const find=s=>cat.querySelector(s)
 const body=find('svg'),head=find('.head'),face=find('.face'),heart=find('.heart')
 const torso=find('.torso'),tail=find('.tail-base'),shade=find('.shade'),hind=find('.hind')
 const paws=cat.querySelectorAll('.paw'),legs=cat.querySelectorAll('.leg')
 body.classList.add('body')
 let feet,underHand
 function depth(pos){
  if(cat.hidden)return
  // The hand must cover the ears during contact. Otherwise sort by the
  // projected feet even after the character has passed the seated cat.
  setDepth(cat,pos,underHand?-.01:feet-ground(pos)[1])
 }
 function pose({point,side,contact=0,nuzzle=0,heart:v=0,underHand:pat=false,
                lift=0,turn=0,look=0,stride=0,walking=0,crouch=0},t=0){
  feet=point[1];underHand=pat
  cat.style.transform='translate3d('+u(point[0])+','+u(feet)+',0)'
  const height=reduced?0:lift
  body.style.transform='translateY('+u(-height)+') scaleX('+side+')'
  shade.style.transform='scale('+(1-height*1.15)+')'
  cat.classList.toggle('happy',contact>.2)
  heart.style.opacity=v
  heart.style.transform='translate('+u(.18*side)+','+u(-.49-(reduced?0:.5*t))+') scale('+(.7+.3*v)+')'

  // Pivot the head first. Lift the haunches, alternate paws, then settle
  // back onto the hind legs without mirroring the sprite mid-stride.
  const bow=7*crouch-4*walking,reach=look*28
  head.setAttribute('transform',shift(reach,bow-4*nuzzle)+' rotate('+(6*nuzzle-3*contact+5*stride)+' 52 68)')
  face.setAttribute('transform',shift(look*10,-3*turn))
  torso.setAttribute('transform',shift(-5*look+2*stride,-13*walking))
  tail.setAttribute('transform',shift(-7*look,-13*walking)+' rotate('+(-56*turn-19*walking+8*stride)+' 76 104)')
  hind.setAttribute('opacity',Math.min(1,walking*4))
  for(let i=0;i<2;i++){
   const swing=(i?1:-1)*stride
   paws[i].setAttribute('transform',shift(reach*.87+7*swing,-10*Math.max(0,swing)))
   legs[i].setAttribute('transform',shift(-reach*.93-7*swing,10*Math.min(0,swing)))
  }
 }
 function show(index,spot,side){
  cat.hidden=index<0
  if(index>=0)pose({point:spot?ground(spot):waiting(index),side:side??(index===3?-1:1)})
 }
 function pat(step,t){pose(catPose(step,'pet',t),t)}
 function leave(step,t){pose(catPose(step,'leave',t),1)}
 return {show,pat,leave,depth}
}
