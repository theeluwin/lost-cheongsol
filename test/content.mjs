import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,mkdtempSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {load,dump} from 'js-yaml'
import {loadContent} from '../scripts/content.mjs'
import {loadAssets} from '../src/assets.mjs'

function fixture(t,edit){
 const dir=mkdtempSync(join(tmpdir(),'walk-yml-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 cpSync(new URL('../content',import.meta.url),dir,{recursive:true})
 const file=join(dir,'stages','home.yml')
 const data=load(readFileSync(file,'utf8'))
 edit(data)
 writeFileSync(file,dump(data))
 return loadContent(dir)
}

test('YML references resolve to world positions and JSON survives bundling',t=>{
 const content=fixture(t,data=>{data.slots[0].p='porch'})
 assert.deepEqual(content.stages.home.slots[0].p,content.story.home.points.porch)
 assert.deepEqual(content,JSON.parse(JSON.stringify(content)))
})
test('invalid named slot and conflicting cues fail before browser startup',t=>{
 assert.throws(()=>fixture(t,data=>{data.slots[0].p='absent'}),/home\.yml.*slots\.0/)
 assert.throws(()=>fixture(t,data=>{data.signals.bell.pond.push(1)}),/home\.yml.*signals\.bell\.pond/)
 assert.throws(()=>fixture(t,data=>{data.signals.bell.pond.push(99)}),/home\.yml.*signals\.bell\.pond/)
})
test('시작할 때 잠긴 장소와 축소본까지 준비하고 마지막 지도 디코딩을 기다린다',async()=>{
 const scenes=Object.values(loadContent().stages)
 const files=new URL('../public/',import.meta.url)
 const expected=readdirSync(files,{recursive:true})
  .filter(name=>/\.(webp|svg)$/.test(name)).map(name=>name.replaceAll('\\','/'))
 const html=readFileSync(new URL('index.html',files),'utf8')
 const staticImages=[...html.matchAll(/<img [^>]*src="([^"]+)"/g)].map(m=>m[1])
 const pending=Promise.withResolvers()
 const decoded=[]
 const ready=loadAssets(scenes,()=>({
  decode(){
   decoded.push(this.src)
   if(this.src==='home.webp')return pending.promise
  }
 }))
 assert.deepEqual(new Set([...decoded,...staticImages]),new Set(expected))
 assert.equal(decoded.length,new Set(decoded).size)
 let finished=false
 ready.then(()=>{finished=true})
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(finished,false)
 pending.resolve()
 const images=await ready
 for(const {id,tools} of scenes){
  for(const file of [id+'.webp','preview/'+id+'.webp',...tools.map(k=>k+'.svg')]){
   assert.equal(images.get(file).src,file)
  }
 }
})

test('깨진 필수 이미지는 시작하기 전에 감지한다',async()=>{
 const scenes=[{id:'campus',tools:[]}]
 await assert.rejects(loadAssets(scenes,()=>({
  complete:true,naturalWidth:0,decode(){throw new Error('unavailable')}
 })),/unavailable/)
})
