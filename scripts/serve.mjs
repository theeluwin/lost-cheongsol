import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {extname} from 'node:path'

const root=new URL('../dist/',import.meta.url)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.mp3':'audio/mpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'}

const server=createServer((req,res)=>{
 const finish=code=>res.writeHead(code).end()
 if(!['GET','HEAD'].includes(req.method))return finish(405)
 const path=req.url.split('?')[0]
 if(!/^\/(?:preview\/)?[A-Za-z0-9._-]*$/.test(path))return finish(404)
 const file=new URL(path==='/'?'index.html':path.slice(1),root)
 const type=types[extname(file.pathname)]
 if(!type||!file.href.startsWith(root.href))return finish(404)
 const stat=statSync(file,{throwIfNoEntry:false})
 if(!stat?.isFile())return finish(404)
 const size=stat.size
 res.setHeader('Content-Type',type)
 res.setHeader('Accept-Ranges','bytes')
 let start=0,end=size-1
 // Safari uses a short byte-range request to probe the soundtrack.
 const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range??'')
 if(range&&(range[1]||range[2])){
  if(!range[1])start=Math.max(0,size-Number(range[2]))
  else{
   start=Number(range[1])
   if(range[2])end=Math.min(end,Number(range[2]))
  }
  if(start>end){res.setHeader('Content-Range','bytes */'+size);return finish(416)}
  res.statusCode=206
  res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 }
 res.setHeader('Content-Length',end-start+1)
 if(req.method==='HEAD')return res.end()
 const stream=createReadStream(file,{start,end})
 stream.on('error',()=>res.destroy())
 res.on('close',()=>stream.destroy())
 stream.pipe(res)
})
server.listen(Number(process.env.PORT??4173),'127.0.0.1',()=>{
 console.log('http://127.0.0.1:'+server.address().port+'/')
})
