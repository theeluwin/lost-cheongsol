import {execFileSync} from 'node:child_process'
import {accessSync,cpSync,rmSync,readdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {stageImages} from '../src/assets.mjs'
import {loadContent} from './content.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const content=loadContent()
const common=['index.html','intro.webp','Subway.mp3','type.woff2','munchi.svg']
for(const file of common)accessSync('public/'+file)
for(const stage of Object.values(content.stages)){
 for(const file of stageImages(stage))accessSync('public/'+file)
}

// Node tests use the same loader. Inline the result so clients don't need
// a YAML parser, a file API or one request per content file.
const data={
 name:'compiled-stages',
 setup(builder){
  builder.onLoad({filter:/[\\/]src[\\/]content\.mjs$/},()=>({
   loader:'json',contents:JSON.stringify(content)
  }))
 }
}
rmSync('dist',{recursive:true,force:true})
cpSync('public','dist',{recursive:true})
await build({
 entryPoints:['src/game.mjs','src/game.css'],outdir:'dist',
 bundle:true,minify:true,legalComments:'inline',target:'es2020',
 plugins:[data],loader:{'.svg':'text'},external:['type.woff2'],logLevel:'info'
})

// Optional authoring step for new Korean glyphs. A normal build uses the
// checked-in subset and needs neither a system font nor a Python toolchain.
if(process.env.PRETENDARD){
 const files=['public/index.html',...readdirSync('src').filter(n=>/\.(mjs|css)$/.test(n)).map(n=>'src/'+n)]
 const text=JSON.stringify(content)+files.map(f=>readFileSync(f,'utf8')).join('')+
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?.,+×…“” ’'
 execFileSync('pyftsubset',[process.env.PRETENDARD,'--flavor=woff2','--output-file=dist/type.woff2',
  '--text='+[...new Set(text)].sort().join('')])
}
