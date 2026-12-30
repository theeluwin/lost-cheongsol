import {stages,story} from './content.mjs'
import {trip} from './trip.mjs'
import {nightLane} from './guide.mjs'

export const nightPlaces=[
 {...stages.home,run:home}
]

// A distant chime draws her down one particular road. With a bell in
// hand, the sound of Munchi answering guides her along the nearest path.
export function home(board){
 const {points,lines,results}=story.home
 const {go,pass,turn,lookAt,say,notice,finish,has}=trip(this,board)
 const {slots}=this
 const flame=board.indexOf('flame'),bell=board.indexOf('bell')
 const ball=board.indexOf('ball'),plank=board.indexOf('plank')
 function pocket(i,run=true){
  if(board[i]==='bell')pass(i,run,{speech:lines.takeBell})
  else if(board[i]==='key'||board[i]==='brush')pass(i,run)
  else if(board[i]==='ball')pass(i,run,{speech:lines.takeBall})
  else if(board[i]==='plank')pass(i,run,{speech:lines.takePlank})
  else go(slots[i].p,run)
 }
 function guide(i){
  notice(i,lines.followLight,.84,{event:'guide'})
  pass(i,true,{event:'light',speech:lines.light})
 }
 function chime(i){
  if(has('bell')){
   notice(i,lines.reply,.93,{event:'ring',carried:true})
   pocket(i)
   return
  }
  notice(i,lines.hearBell,.91,{event:'ring'})
  pass(i,true,{speech:lines.followBell})
 }
 function fireflies(){
  lookAt(points.glow)
  say(bell===5?lines.eyes:lines.glow)
  go(points.meadow,true)
  go(points.fireflies,true)
  return finish('fireflies',{hint:bell===5?results.fireflies.hintWithBell:results.fireflies.hint})
 }
 if(flame===0)pass(0,true,{event:'light',speech:lines.light})
 else pocket(0)
 go(points.lanternFork)
 const lane=nightLane(flame,bell)
 let garden
 if(lane===1){
  if(flame===1)guide(1)
  else if(bell===1)chime(1)
  else{
   lookAt(slots[1].p)
   say(lines.spicy,.87)
   pocket(1)
  }
  go(points.stallFork)
  // A bell beside the stall draws her to the food. Only a chime from
  // the pond (or Munchi answering an earlier chime) turns her away.
  if(bell!==0&&bell!==2){
   say(lines.stall)
   go(points.stall,true)
   return finish('late',{hint:has('bell')?results.late.hintWithBell:results.late.hint})
  }
  chime(2)
  go(points.flowerBed,true)
  garden=true
 }else if(lane===3||lane===5){
  if(lane===5){
   if(flame===5)guide(5)
   else chime(5)
   go(points.southCorner)
   pocket(6)
   go(points.pond)
   if(bell===5||(!has('bell')&&bell!==7))return fireflies()
   chime(7)
   go(points.fountain,true)
   // The lower lane reaches the paw prints without taking the flower path.
   garden=false
  }else{
   if(flame===3)guide(3)
   else if(bell===3)chime(3)
   else pocket(3)
   go(points.fountain)
   if(bell===4){
    chime(4)
    go(points.flowerBed,true)
    garden=true
   }else if(bell===8||has('bell')){
    if(bell===3)pocket(8)
    else chime(8)
    garden=false
   }else{
    say(lines.sound)
    pocket(7,true)
    go(points.pond,true)
    return fireflies()
   }
  }
 }else{
  say(lines.lamp)
  pocket(1)
  go(points.lamp)
  return finish('dark')
 }

 // The dog and the hiding spot share a junction. The ball must be on
 // a path with paw prints, far enough away to draw the dog off the trail.
 say(lines.ears,1.12,{event:'peek'})
 if(garden)pocket(11,true)
 else{
  if(flame===5)pocket(8,true)
  go(points.pawPrints,true)
  pocket(12)
 }
 go(points.junction,true)
 turn(-55)
 say(lines.call,1.05,{event:'call'})
 if(!has('ball')&&ball!==9&&ball!==10){
  say(lines.bark,1.64,{event:'bark'})
  return finish('bark')
 }
 if(has('ball'))say(lines.toss,.68,{event:'toss',spot:9})
 say(lines.fetch,1.42,{event:'fetch',spot:has('ball')?9:ball})
 say(lines.emerge,1.08,{event:'emerge'})
 if(!has('brush'))return finish('burrs')
 say(lines.groom,1.62,{pose:'brush',event:'groom'})
 say(lines.follow,.87,{event:'follow'})

 // A bundle can be picked up anywhere on the route. At the last fork
 // she takes the bank with timber, or heads for the key if already carrying it.
 const carrying=has('plank')
 const north=carrying?board[14]!=='key'&&board[16]!=='key':plank!==14
 const bank=north?13:14
 if(carrying||plank===bank){
  const towardKey=[13,14,15,16].includes(board.indexOf('key'))
  notice(bank,carrying?(towardKey?lines.seeKey:lines.placePlank):lines.seePlank,.78,{event:'found'})
 }
 pocket(bank,false)
 if(!has('plank'))return finish('broken')
 say(lines.build,1.04,{event:'bridge',spot:bank})
 const landing=north?points.northBank:points.westBank
 go(landing,false)
 lookAt(this.flag)
 say(lines.sightHome,.62,{event:'sightHome'})
 pocket(north?15:16,true)
 go(points.porch,true)
 if(!has('key'))return finish('locked')
 say(lines.unlock,.72,{event:'unlock'})
 return finish('clear')
}
