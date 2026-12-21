import test from 'node:test'
import assert from 'node:assert/strict'
import {merge,parse} from './feeds.js'
const day=86400000
const now=Date.now()
const article={title:'Астрономы нашли ещё одну планету в далёкой галактике',url:'https://nplus1.ru/news',source:'N + 1',date:now}
test('Семь дней, ссылки, заголовки и близкие дубли',()=>{
 const old={...article,date:now-day*6,title:'Древние леса',url:'https://nplus1.ru/forest'}
 assert.deepEqual(merge([article,old,
  {...old,url:old.url+'?utm_source=rss',title:'Лес'},
  {...old,url:old.url+'2',title:'Древние леса!'},
  {...old,url:old.url+'3',title:'Горы',date:now-day*8},
  {...article,url:article.url+'2',title:article.title+' Андромеды'}
 ],now),[article,old])
})
test('Отбор заголовков и тем',()=>{
 const item=title=>parse('<rss><channel><item><title>'+title+'</title><link>https://nplus1.ru/a</link><pubDate>'+new Date().toUTCString()+'</pubDate></item></channel></rss>','N + 1')
 for(const title of ['Рецепт пирога','Выступление президента','Промокод на ноутбук'])assert.equal(item(title).length,0)
 assert.equal(item('Новая модель OpenAI')[0].topic,8)
})
