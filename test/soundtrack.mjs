import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {soundtrack,musicGain,preloadTrack} from '../src/soundtrack.mjs'

function setup(){
 const doc=new EventTarget(),win=new EventTarget()
 const player={paused:true,plays:0,currentTime:0,play(){this.paused=false;this.plays++;return Promise.resolve()},pause(){this.paused=true}}
 const audio={
  sources:0,createGain(){return {gain:{},connect(){}}},
  createMediaElementSource(el){
   this.sources++
   assert.equal(el,player)
   return {connect:node=>{this.level=node.gain.value}}
  }
 }
 const play=soundtrack(player,()=>audio,doc,win)
 const visibility=hidden=>{doc.hidden=hidden;doc.dispatchEvent(new Event('visibilitychange'))}
 return {play,player,audio,win,visibility}
}
test('one continuous track through restarts and page changes',()=>{
 const {play,player,audio,visibility}=setup()
 play()
 player.currentTime=43.2
 play();play()
 assert.equal(player.plays,1)
 visibility(true)
 assert.equal(player.paused,true)
 visibility(false)
 assert.equal(player.paused,false)
 assert.equal(player.currentTime,43.2)
 assert.equal(audio.sources,1)
 assert.equal(audio.level,musicGain)
 assert.ok(Math.abs(20*Math.log10(audio.level)+16)<.01)
})
test('the next pointer or keyboard gesture recovers blocked autoplay',async()=>{
 for(const name of ['pointerdown','pointerup','keydown']){
  const {play,player,win,audio}=setup()
  const original=player.play
  player.play=()=>Promise.reject(new Error('not allowed'))
  play()
  await Promise.resolve()
  player.play=original
  win.dispatchEvent(new Event(name))
  assert.equal(player.paused,false)
  assert.equal(audio.sources,1)
 }
})
test('title credit links to the original, without playback controls',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
 assert.match(html,/<audio[^>]*loop[^>]*data-src="Subway\.mp3"/)
 assert.match(html,/1i1WyL0eNBg[^>]*>theeluwin - Subway<\/a>/)
 assert.doesNotMatch(html,/id="(?:listen|music|i-music|i-pause)"|<audio[^>]*controls/)
})
test('HTML audio can still start if Web Audio routing is unavailable',()=>{
 const {play,player,audio}=setup()
 audio.createMediaElementSource=()=>{throw new Error('unsupported source')}
 play()
 assert.equal(player.volume,musicGain)
 assert.equal(player.paused,false)
})

test('음원이 완전히 내려온 뒤 한 번만 연결한다',async()=>{
 const player=Object.assign(new EventTarget(),{dataset:{src:'Subway.mp3'}})
 const body=Promise.withResolvers()
 let requests=0
 const ready=preloadTrack(player,async url=>{
  assert.equal(url,player.dataset.src)
  requests++
  return {ok:true,blob:()=>body.promise}
 })
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(player.src,undefined)
 body.resolve(new Blob(['audio'],{type:'audio/mpeg'}))
 await ready
 assert.match(player.src,/^blob:/)
 assert.equal(requests,1)
 URL.revokeObjectURL(player.src)
})
test('음원 사전 로드가 실패해도 원래 주소로 재생할 수 있다',async()=>{
 const player={dataset:{src:'Subway.mp3'}}
 await preloadTrack(player,async()=>({ok:false,status:503}))
 assert.equal(player.src,player.dataset.src)
})
