// Start resumes the new place. Also unlock the next place in the picker immediately.
const key='cheongsol.walk.completed.v1'
export function progress(count,storage=()=>window.localStorage){
 function read(){
  try{
   const n=Number(storage().getItem(key))
   if(Number.isSafeInteger(n)&&n>=0&&n<=count)return n
  }catch{}
  return 0
 }
 let cleared=read()
 function completed(){return cleared=Math.max(cleared,read())}
 return {
  completed,
  resume(){return completed()%count},
  unlocked(i){return Number.isInteger(i)&&i>=0&&i<count&&i<=completed()},
  replay(i){return Number.isInteger(i)&&i>=0&&i<completed()},
  clear(i){
   if(i!==completed()||i>=count)return
   cleared=i+1
   try{storage().setItem(key,String(cleared))}catch{}
  }
 }
}
