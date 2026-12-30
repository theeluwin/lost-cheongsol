import {stages,story} from './content.mjs'
import {attracts} from './guide.mjs'
import {trip} from './trip.mjs'

export const dayPlaces=[
 {...stages.library,run:library},
 {...stages.studio,run:studio}
]

// The book chooses a side of the lawn. Each side has a different
// temptation, so the cone must close the spur that she will actually see.
export function library(board){
 const {points,lines,results}=story.library
 const {go,pass,lookAt,say,notice,finish,has}=trip(this,board)
 const sees=(i,item)=>board[i]===item
 const blocked=()=>finish('blocked')
 const look=i=>lookAt(this.slots[i].p)
 if(sees(0,'cone')){go(points.blockedStart);return blocked()}
 pass(0);go(points.lawn)
 const north=attracts(board,1,'book')
 if(!north&&!attracts(board,4,'book')&&!has('book')){
  look(1)
  if(sees(1,'cone'))return blocked()
  say(lines.search)
  pass(1,true);go(points.marketFork,true)
  if(sees(2,'cone'))return blocked()
  pass(2);go(points.bookSearch)
  return finish('search',{speech:has('book')?results.search.speechWithBook:results.search.speech})
 }
 const lane=north?1:4
 look(lane)
 if(sees(lane,'cone'))return blocked()
 const event=north?'picnicLane':'cafeLane'
 if(!has('book'))notice(lane,lines.seeBook,.88,{event})
 else say(lines.due,.88,{event})
 pass(lane,true)
 if(north){
  go(points.marketFork,true)
  if(!sees(2,'cone')){
   lookAt(this.slots[2].p)
   say(lines.firstEdition)
   pass(2,true);go(points.market,true)
   return finish('picnic')
  }
  say(lines.marketClosed)
  pass(3)
 }else{
  go(points.cafeFork,true)
  if(!sees(5,'cone')){
   say(lines.freeTable)
   pass(5,true);go(points.cafe,true)
   return finish('cafe')
  }
  say(lines.cafeClosed)
  pass(6)
 }
 go(points.wind)
 if(!has('clip')){
  say(lines.scatter,1.12,{event:'scatter'})
  pass(7,true,sees(7,'clip')?{speech:lines.clipTooLate}:{})
  go(points.paperChase,true)
  return finish('paper')
 }
 say(lines.saved,.96,{event:'wind'})
 pass(8);go(points.gateFork)
 if(!has('card')&&!attracts(board,10,'card')){
  lookAt(this.slots[9].p)
  say(sees(9,'card')?lines.seeCardAtStatue:lines.findCard)
  pass(9,true);go(points.portrait)
  lookAt(points.statue)
  say(lines.portrait,.92)
  return finish('lost',{
   hint:has('card')?results.lost.hintWithCard:results.lost.hint,
   event:'portrait',pose:'portrait'
  })
 }
 lookAt(this.slots[10].p)
 if(has('card'))say(lines.haveCard,.93)
 else notice(10,lines.seeCard,.93)
 pass(10,true);go(points.gate)
 lookAt(points.reader)
 say(lines.gate,1.37,{event:'gate'})
 go(points.inside,false);go(points.returns)
 lookAt(points.dropBox)
 say(lines.returnBook,1.4,{event:'return'})
 return finish('clear')
}

export function studio(board){
 const {points,lines,results}=story.studio
 const {go,pass,lookAt,say,notice,finish,has}=trip(this,board)
 const sees=(i,item)=>board[i]===item
 pass(0);go(points.concertFork)
 if(!has('phones')&&!attracts(board,1,'phones')){
  say(sees(2,'phones')?lines.phonesAtConcert:lines.intro,1,{event:'listen'})
  pass(2,true);go(points.concert,true)
  return finish('busk')
 }
 lookAt(this.slots[1].p)
 if(!has('phones'))notice(1,lines.seePhones,.85)
 pass(1,true);go(points.pianoFork)
 // Only the first item on each exit can be seen from the piano.
 // The cassette pulls her away from an impromptu piano recital.
 const flowers=attracts(board,4,'tape')
 if(!flowers&&!has('tape')&&!attracts(board,6,'tape')){
  lookAt(this.slots[3].p)
  say(sees(3,'tape')?lines.tapeAtPiano:lines.piano)
  pass(3,true);go(points.piano,true)
  return finish('piano',{event:'listen'})
 }
 const lane=flowers?4:6
 lookAt(this.slots[lane].p)
 const event=flowers?'flowerLane':'parkLane'
 if(has('tape'))say(lines.playTape,.99,{event})
 else notice(lane,flowers?lines.tapeAtFlowers:lines.tapeAtPark,.99,{event})
 pass(lane,true)
 if(flowers)go(points.flowers,true)
 pass(lane+1,true)
 if(!flowers)go(points.park)
 const first=flowers?points.flowerAsphalt:points.parkAsphalt
 go(first)
 if(!has('shoes'))return finish('feet')
 // Notes rise at the crossing and on pickup.
 say(lines.shoes,.84,{event:'rhythm',beat:0})
 go(points.meetingPoint);pass(8);go(points.burgerFork)
 if(!has('pizza')&&!attracts(board,10,'pizza')){
  say(sees(9,'pizza')?lines.pizzaAtTruck:lines.burger)
  pass(9,true);go(points.burgerTruck,true)
  return finish('truck',{speech:has('pizza')?results.truck.speechWithPizza:results.truck.speech})
 }
 lookAt(this.slots[10].p)
 if(!has('pizza'))notice(10,lines.seePizza,.91)
 pass(10,true);go(points.towelFork)
 if(!has('towel')){
  say(lines.coffee,1.1)
  pass(11,true)
  if(!has('towel')){
   go(points.towels)
   return finish('spill')
  }
  go(points.towelFork,true)
 }
 go(points.spill,false)
 say(lines.wipe,1.43,{event:'wipe',pose:'wipe'})
 say(lines.myPart,.87,{event:'listen'})
 go(points.studio,true)
 return finish('clear')
}
