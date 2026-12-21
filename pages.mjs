import {writeFile,copyFile} from 'node:fs/promises'
import {news} from './feeds.js'

const result=await news()
if(result.ok){
 const articles=await result.json()
 await writeFile('dist/news.json',JSON.stringify(articles))
 console.log('Получено статей',articles.length)
}else if(process.env.GITHUB_EVENT_NAME==='schedule'){
 throw Error('RSS недоступны. Предыдущая публикация сохранена.')
}else{
 console.warn('::warning::RSS недоступны, использована встроенная подборка')
 await copyFile('seed.json','dist/news.json')
}
