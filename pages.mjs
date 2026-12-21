import {thumbnails} from "./covers.mjs"
import {readFile} from "node:fs/promises"
import {writeFile,copyFile} from 'node:fs/promises'
import {news} from './feeds.js'

const result=await news()
if(result.ok){
 const articles=await result.json()
 await thumbnails(articles)
 await writeFile('dist/news.json',JSON.stringify(articles))
 console.log('Получено статей',articles.length)
}else if(process.env.GITHUB_EVENT_NAME==='schedule'){
 throw Error('RSS недоступны. Предыдущая публикация сохранена.')
}else{
 console.warn('::warning::RSS недоступны, использована встроенная подборка')
 await copyFile('seed.json','dist/news.json')
}
export async function embed() {
const json=await readFile('dist/news.json','utf8')
const html=await readFile('dist/index.html','utf8')
await writeFile('dist/index.html',html.replace('</head>',()=>'<script type="application/json" id="initial">'+json.replaceAll('<','\\u003c')+'</script></head>'))
}
await embed()
