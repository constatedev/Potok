import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {news,merge} from './feeds.js'
import {thumbnails} from './covers.mjs'

const result=await news()
const fresh=await result.json()
let previous=[]
try{
 previous=JSON.parse(await readFile('.archive/news.json','utf8'))
}catch(e){if(e.code!=='ENOENT')throw e}
if(!previous.length&&process.env.GITHUB_REPOSITORY==='constatedev/Potok'){
 try{
  const res=await fetch('https://constatedev.github.io/Potok/news.json',{signal:AbortSignal.timeout(6000)})
  if(res.ok)previous=(await res.json()).map(x=>({...x,img:x.original||null}))
 }catch{console.warn('Архив не найден')}
}
if(!fresh.length&&process.env.GITHUB_ACTIONS)throw Error('RSS недоступны, сохраняем текущую публикацию')
let articles=merge([...fresh,...previous])
if(!articles.length){
 if(process.env.GITHUB_ACTIONS)throw Error('Нет свежих статей')
 articles=JSON.parse(await readFile('seed.json','utf8'))
}
console.log('Sources',new Set(fresh.map(x=>x.source)).size,'Fresh',fresh.length,'Week',articles.length)
await mkdir('.archive',{recursive:true})
await writeFile('.archive/news.json',JSON.stringify(articles))
const images=new Set()
for(const x of articles){
 if(images.has(x.img))x.img=null
 if(x.img)images.add(x.img)
 x.original=x.img
}
const first=articles.slice(0,24)
await thumbnails(first)
for(const x of first)if(!x.img)x.img=x.original
for(const x of articles)if(x.img===x.original)delete x.original
await writeFile('dist/news.json',JSON.stringify(articles))
const html=await readFile('dist/index.html','utf8')
const initial=JSON.stringify(first).replaceAll('<','\\u003c')
await writeFile('dist/index.html',html.replace('</head>',()=>'<script type="application/json" id="initial">'+initial+'</script></head>'))
