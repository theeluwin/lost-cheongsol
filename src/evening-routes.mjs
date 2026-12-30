import {stages,story} from './content.mjs'
import {attracts} from './guide.mjs'
import {trip} from './trip.mjs'

export const eveningPlaces=[
 {...stages.festival,run:festival},
 {...stages.harbor,run:harbor}
]

// Mic and wristband have identical reach. Take the nearest visible piece
// of stage gear, and check the pair at either entrance.
export function festival(board){
 const {points,lines,results}=story.festival
 const {go,pass,lookAt,say,notice,finish,has}=trip(this,board)
 const gear=i=>attracts(board,i,'mic','band')
 const gearCue=i=>notice(i,board[i]==='mic'?lines.seeMic:lines.seeBand,.78)
 const picnic=()=>{
  const ready=has('mic')||has('band')
  if(ready&&attracts(board,12,'battery'))notice(12,lines.batteryAtPicnic)
  else say(lines.apple)
  pass(12);go(points.picnic)
  const ending=results.picnic
  const hint=has('battery')
   ? (has('mic')?ending.hintWithMicAndBattery:ending.hintWithBattery)
   : (ready?ending.hintWithGear:ending.hint)
  return finish('picnic',{hint})
 }
 const gate=side=>{
  go(side==='west'?points.westGate:points.eastGate,false)
  say(lines.passGate,.83,{event:side})
  go(side==='west'?points.westExit:points.eastExit,false)
 }
 const guest=west=>{
  if(!west)go(points.balloonFork)
  if(gear(3))gearCue(3)
  else{
   lookAt(points.balloonCart)
   say(lines.balloons)
  }
  pass(3);go(points.balloons)
  const ending=results.guest
  const hint=has('mic')&&has('band')?ending.hintWithBoth:
   has('band')?ending.hintWithBand:ending.hint
  return finish('guest',{hint})
 }
 pass(16);go(points.entrance)
 const west=gear(0)
 if(west){
  gearCue(0);pass(0);go(points.balloonFork)
  if(!gear(2)&&!(has('mic')&&has('band')))return guest(true)
  if(gear(2))gearCue(2)
  pass(2)
  gate('west');go(points.arcadeFork)
  if(!attracts(board,4,'sign')){
   if(board[5]==='sign')notice(5,lines.arrowToArcade)
   else{lookAt(this.slots[5].p);say(lines.bear)}
   pass(5);go(points.arcade)
   return finish('toy')
  }
  notice(4,lines.seeArrow,.75)
  pass(4);pass(13)
  if(!has('battery')&&!attracts(board,7,'battery')){
   if(attracts(board,6,'battery')){
    notice(6,lines.batteryByDesk)
    pass(6);go(points.backstageJunction)
   }else{
    say(lines.noPower)
    pass(6);go(points.soundDesk,false)
    return finish('dead')
   }
  }else if(!has('battery'))notice(7,lines.batteryByGarland,.74)
  pass(7)
 }else{
  if(gear(1))gearCue(1)
  pass(1);go(points.picnicFork)
  if((!has('mic')&&!has('band'))||(!has('battery')&&!attracts(board,8,'battery')))return picnic()
  if(!has('battery'))notice(8,lines.batteryAtBooth,.76)
  else say(lines.booth)
  pass(8);go(points.soundFork)
  if(!gear(9)&&!(has('mic')&&has('band')))return guest(false)
  if(gear(9))gearCue(9)
  pass(9);go(points.popcornFork)
  if(!attracts(board,10,'sign')){
   if(board[11]==='sign')notice(11,lines.arrowToMarket)
   else say(lines.popcorn)
   pass(11);go(points.market)
   return finish('market')
  }
  notice(10,lines.followArrow,.78)
  pass(10);gate('east')
 }
 pass(14)
 // Both terminals are empty until the cable unrolls. The tape can
 // also be set down at the crossing for use right there.
 go(points.amp,false)
 const socket=board[15]
 if(!has('cable')&&socket!=='cable')return finish('unplugged')
 say(lines.connect,1.17,{event:'power',...(socket==='cable'?{take:15,item:'cable'}:{})})
 if(!has('gaffer')&&socket!=='gaffer')return finish('cord')
 say(lines.tape,1.21,{event:'secure',pose:'wipe',...(socket==='gaffer'?{take:15,item:'gaffer'}:{})})
 say(lines.nameCalled,.91)
 go(points.stage,true)
 return finish('clear')
}

// Two approaches to the booth and a loop around the photo booth. The sound of
// the phone can change the route at any of three successive crossings.
export function harbor(board){
 const {points,lines,results}=story.harbor
 const {go,pass,turn,lookAt,say,notice,finish,has}=trip(this,board)
 go(points.entrance)
 if(attracts(board,0,'coin')){
  lookAt(this.slots[0].p)
  notice(0,lines.coinAtBooth)
  pass(0,true);go(points.gullFork,true)
 }else{
  if(board[1]==='coin')notice(1,lines.coinOnRail)
  else say(lines.boatPhoto)
  pass(1,true);go(points.coastFork,true)
  if(!has('coin')){
   pass(11,true);go(points.pier,true);pass(12,true)
   return finish('noCoin')
  }
  if(!attracts(board,9,'ticket')){
   say(lines.fare)
   pass(11,true);go(points.pier,true);pass(12,true)
   return finish('fare')
  }
  lookAt(this.slots[9].p)
  say(lines.seeTicket)
  pass(9,true);go(points.shortcut,true);pass(6,true);go(points.gullFork,true)
 }
 if(!has('ticket')&&!attracts(board,2,'ticket')){
  lookAt(this.slots[3].p)
  if(attracts(board,3,'ticket'))notice(3,lines.ticketByGulls,1,{event:'gulls'})
  else say(lines.gulls,1,{event:'gulls'})
  pass(3,true);go(points.gulls,true)
  return finish('gulls',{hint:has('ticket')?results.gulls.hintWithTicket:results.gulls.hint})
 }
 lookAt(this.slots[2].p)
 if(!has('ticket'))notice(2,lines.ticketAtBooth)
 pass(2);go(points.boothFork);pass(4);go(points.photoBooth)
 turn(9)
 say(lines.smile,1.64,{event:'photo',pose:'photo'})
 if(has('stamp')){
  say(lines.stamp,1.12,{event:'stamp'})
  go(points.boothFork)
  if(attracts(board,5,'phone')){
   say(lines.phone,.96,{ring:true,source:this.slots[5].p})
   pass(5,true);go(points.upperCorner,true);pass(7,true)
  }else{
   go(points.gullFork);pass(6)
  }
 }else{
  go(points.boothFork)
  if(attracts(board,5,'stamp')){
   notice(5,lines.seeStamp)
   pass(5,true);say(lines.stamp,1.12,{event:'stamp'})
   go(points.upperCorner);pass(7)
  }else{
   go(points.gullFork)
   if(!attracts(board,6,'stamp')){
    say(lines.anotherPhoto)
    go(points.boothFork,true);go(points.photoBooth,true)
    return finish('noStamp')
   }
   lookAt(this.slots[6].p)
   notice(6,lines.certify)
   pass(6,true);say(lines.stamp,1.12,{event:'stamp'})
  }
 }
 go(points.shortcut)
 if(has('phone')||attracts(board,8,'phone')){
  lookAt(this.slots[8].p)
  say(has('phone')?lines.shortcut:lines.hearPhone,.98,{ring:true,event:'direct',source:has('phone')?null:this.slots[8].p})
  pass(8,true)
 }else{
  if(attracts(board,9,'phone'))notice(9,lines.phoneBelow,.82,{ring:true,source:this.slots[9].p})
  else say(lines.askDirections)
  pass(9);go(points.coastFork)
  if(has('phone')||attracts(board,10,'phone')){
   lookAt(this.slots[10].p)
   say(has('phone')?lines.mainStreet:lines.coastPhone,.96,{ring:true,event:'coast',source:has('phone')?null:this.slots[10].p})
   pass(10,true);go(points.promenade,true)
  }else{
   if(!attracts(board,11,'phone')){
    say(lines.askCaptain)
    pass(11,true);go(points.pier,true);pass(12,true)
    return finish('boat')
   }
   say(lines.pierPhone,.98,{ring:true,event:'pier',source:this.slots[11].p})
   pass(11,true);go(points.pier,true);pass(12,true)
   say(lines.map)
   go(points.seawall,true);go(points.promenade,true)
  }
  pass(13,true)
 }
 go(points.fishFork,true)
 if(!has('fan')){
  lookAt(this.slots[14].p)
  say(lines.fishCakes)
  pass(14,true);go(points.fishCakes,true)
  return finish('fish')
 }
 say(lines.fan,1.19,{event:'fan'})
 lookAt(points.grill)
 say(lines.burning,.85)
 pass(15,true);go(points.grill,true)
 if(!has('tongs'))return finish('burnt')
 turn(29)
 say(lines.flip,1.26,{event:'grill'})
 return finish('clear')
}
