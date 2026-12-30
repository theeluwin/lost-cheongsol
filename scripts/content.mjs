import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {load,JSON_SCHEMA} from 'js-yaml'

const base=fileURLToPath(new URL('../content/',import.meta.url))
const ids=['campus','library','studio','festival','harbor','home']
const text=v=>typeof v==='string'&&v.trim().length>0
const coord=(p,n=2)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite)
const table=v=>v!=null&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length>0

// Resolve named coordinates once, before either the browser or the tests run.
export function loadContent(directory=base){
 const stages={},story={},items={},signals={}
 function read(kind,id){
  const filename=join(directory,kind,id+'.yml')
  return load(readFileSync(filename,'utf8'),{filename,schema:JSON_SCHEMA})
 }
 for(const id of ids){
  function check(value,field){
   if(!value)throw new Error(id+'.yml — 잘못된 값 또는 누락된 항목 ('+field+')')
  }
  const scene=read('stages',id),script=read('story',id)
  for(const k of ['points','lines','results'])check(table(script?.[k]),'story.'+k)
  const {points,lines,results}=script
  for(const [k,v] of Object.entries(points))check(coord(v),'points.'+k)
  for(const [k,v] of Object.entries(lines))check(text(v),'lines.'+k)
  check(results.clear,'results.clear')
  for(const [k,v] of Object.entries(results)){
   if(id==='campus')check(Array.isArray(v)&&v.length===2&&v.every(text),'results.'+k)
   else check(table(v)&&[v.speech,v.title,v.hint,...Object.values(v)].every(text),'results.'+k)
  }
  for(const k of ['items','signals'])check(table(scene?.[k]),k)
  const {items:tools,signals:sight,...data}=scene
  for(const k of ['name','goal','line'])check(text(data[k]),k)
  check(Number.isFinite(data.width)&&data.width>0,'width')
  check(/^#[\da-f]{6}$/i.test(data.color),'color')
  check(coord(data.flag,3),'flag')
  check(coord(data.start),'start')
  if(id==='campus')for(const k of ['bench','water'])check(coord(data[k]),k)
  check(Array.isArray(data.slots)&&data.slots.length,'slots')
  for(const [i,slot] of data.slots.entries()){
   if(typeof slot?.p==='string')slot.p=points[slot.p]
   check(text(slot?.place)&&coord(slot.p),'slots.'+i)
   check(slot.arrow===undefined||['left','right','up','down'].includes(slot.arrow),'slots.'+i+'.arrow')
  }
  for(const [key,value] of Object.entries(tools)){
   check(/^[a-z]+$/.test(key)&&!(key in items)&&text(value?.label),'items.'+key)
   if(id!=='campus'&&!['cone','sign'].includes(key))check(text(value.pickup),'items.'+key+'.pickup')
   if(value.foot!=null)check(Number.isFinite(value.foot)&&value.foot>0&&value.foot<=128,'items.'+key+'.foot')
   items[key]=value
  }
  for(const [key,exits] of Object.entries(sight)){
   check(Object.hasOwn(tools,key)&&table(exits),'signals.'+key)
   const seen=new Set()
   signals[key]=Object.entries(exits).map(([name,slots])=>{
    const field='signals.'+key+'.'+name
    check(coord(points[name])&&Array.isArray(slots)&&slots.length,field)
    for(const i of slots){
     check(Number.isInteger(i)&&data.slots[i]&&!seen.has(i),field+'['+i+']')
     seen.add(i)
    }
    return [points[name],...slots]
   })
  }
  stages[id]={id,...data,tools:Object.keys(tools)}
  story[id]=script
 }
 return {stages,story,items,signals}
}
