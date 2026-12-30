// The uploaded stereo master is -13.9 LUFS. Leave room for the short
// gameplay cues without re-encoding the file or altering the SFX bus.
export const musicGain=10**(-16/20)

// Fetch the complete MP3 once. Waiting for canplaythrough instead can
// leave the title blocked on mobile browsers until a user gesture.
export async function preloadTrack(player,request=fetch){
 const source=player.dataset.src
 try{
  const response=await request(source)
  if(!response.ok)throw new Error('Audio '+response.status)
  const url=URL.createObjectURL(await response.blob())
  // Keep the URL alive across stage changes and back/forward cache restores.
  player.addEventListener('error',()=>{
   URL.revokeObjectURL(url)
   player.src=source
   player.play()?.catch(()=>{})
  },{once:true})
  player.src=url
 }catch{
  // Keep native playback available if the browser cannot buffer a Blob.
  player.src=source
 }
}

// A single looping element survives stage changes and retries. On browsers
// with restricted autoplay, the first game gesture starts the same track.
export function soundtrack(player,unlock,doc=document,win=window){
 let connected=false
 function play(){
  if(doc.hidden)return
  const context=unlock()
  if(!connected){
   try{
    if(context?.createMediaElementSource){
     const level=context.createGain()
     level.gain.value=musicGain
     level.connect(context.destination)
     context.createMediaElementSource(player).connect(level)
    }else player.volume=musicGain
   }catch{player.volume=musicGain}
   connected=true
  }
  if(player.paused)player.play()?.catch(()=>{}) // retry on the next gesture
 }
 function pause(){player.pause()}
 doc.addEventListener('visibilitychange',()=>doc.hidden?pause():play())
 win.addEventListener('pagehide',pause)
 win.addEventListener('pageshow',play)
 win.addEventListener('pointerdown',play,{passive:true})
 win.addEventListener('pointerup',play,{passive:true})
 win.addEventListener('keydown',play)
 return play
}

// Two short calls. The upper partial falls away faster than the main cry.
export function gulls(audio){
 const now=audio.currentTime
 for(const [offset,hz,length,volume] of [[.07,1050,.38,.038],[.52,920,.31,.027]]){
  const t=now+offset
  for(const harmonic of [1,2]){
   const osc=audio.createOscillator(),amp=audio.createGain()
   const v=volume*(harmonic===1?1:.38),f=hz*harmonic
   osc.frequency.setValueAtTime(f*.78,t)
   for(const [x,p] of [[.12,1.24],[.24,1.33],[.38,1.19],[.51,1.22],[.75,.86],[1,.66]])
    osc.frequency.exponentialRampToValueAtTime(f*p,t+x*length)
   amp.gain.setValueAtTime(.0001,t)
   amp.gain.linearRampToValueAtTime(v,t+.034)
   amp.gain.exponentialRampToValueAtTime(v*.58,t+.45*length)
   amp.gain.exponentialRampToValueAtTime(.0001,t+length*(harmonic===1?1:.79))
   osc.connect(amp);amp.connect(audio.destination)
   osc.start(t);osc.stop(t+length)
  }
 }
}
