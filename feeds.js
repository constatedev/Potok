import {XMLParser} from 'fast-xml-parser'
import {sources} from './sources.js'
const skip=/полит|президент|депутат|санкци|правительств|выбор[аыо]|военн|войн|оружи|боеприпас|министр|кремл|путин|трамп|украин|нато\b|госдум|конгресс|парламент|израил|террор|рецепт|кулинар|приготов|блюд|салат|пирог|выпеч|готовить|скидк|распродаж|власти |властей|зеленск|премьер-министр|геополит|погибш|госдеп|байден|избирател|бундестаг|парти[ия] |госдума|конфликт на|мирн.{0,6}переговор|промокод|рекламн|на правах рекламы|партн[её]рский материал|купить|промоакц|розыгрыш|кешбэк|кэшбэк|aliexpress|выгодн.{0,6}цен|дешевле|букмекер|казино|ставки на|законопроект|сенатор|белый дом|лидер стран|геополит|губернатор|ракетн.{0,5}удар|боевы[ех]|пентагон|мобилизац|минобороны|беспилотник|дипломат|кондитер|завтрак|маринад|кухн[ие]|вкусн|как варить/i
const rules=[
 [/фильм|кинозал|кинопрокат|сериал|режисс[её]р|акт[её]р|мультфильм|кинотеатр|netflix/i,6,10],
 [/(?:^|[^а-я])ии(?:$|[^а-я])|искусственн.{0,5}интеллект|нейросет|языков.{0,5}модел|openai|chatgpt|gemini|claude|anthropic|deepseek|\b(ai|llm|gpt)\b/i,8,13],
 [/смартфон|iphone|планшет|наушник|пиксел[ья]|galaxy|redmi|ноутбук|гаджет|смарт-час|ipad|airpods/i,7,10],
 [/браузер|интернет|мессенджер|телеграм|telegram|whatsapp|youtube|сайт|соцсет|облачно|фишинг|хакер|уязвимост|кибер/i,9,12],
 [/космо|звезд|звёзд|орбит|телескоп|starship|планет|лун[ыан]|солнц|галактик|астрон/i,1,5],
 [/кошк|собак|шимпанзе|птиц|деревь|лес[ау]|растен|животн|свинь|моллюск|кит[аы]|динозавр|океан|биолог/i,3,8],
 [/(?:^|[^а-я])игр[уыаое]|nintendo|гейм|playstation|steam|xbox/i,4,4],
 [/автомобил|электромобил|кроссовер|электрокар|tesla|спидометр/i,5,3],
 [/робот|андроид|процессор|компьютер|технологи|смартфон|нейро(сет|морф)|google|apple|nvidia|openai|android|\bai\b|\sии(\s|$)|llm/i,0,10]
]
export function parse(xml,source){
 const items=new XMLParser({ignoreAttributes:false,processEntities:false}).parse(xml).rss.channel.item
 return [items].flat().filter(Boolean).flatMap(x=>{
 const title=String(x.title?.['#text']??x.title??'').replace(/<[^>]*>/g,'').replace(/&#(\d{1,6});/g,(_,n)=>String.fromCodePoint(Number(n))).replaceAll('&amp;','&').replaceAll('&quot;','"').replace(/\s+/g,' ').trim()
 const url=String(x.link).replaceAll('&amp;','&')
 const date=Date.parse(x.pubDate)
 if(!title||title.length>300||!/^https:\/\//.test(url)||!date||skip.test(title+' '+String(x.description).replace(/<[^>]*>/g,'')))return []
 const match=rules.find(([re])=>re.test(title))
 const fallback=sources[source][1]
 if(!match&&fallback<0)return []
 const [,topic,photo]=match||[null,fallback,6]
 const img=x['media:content']?.['@_url']||x.enclosure?.['@_url']||String(x['content:encoded']||x.description).match(/<img[^>]*?src=["'](https:[^"']+)/i)?.[1]
 return [{source,title,url,date,topic,photo,img:typeof img==='string'&&img.startsWith('https://')?img.replaceAll('&amp;','&'):null}]
 })
}
export async function news(){
 const groups=await Promise.all(Object.entries(sources).map(async ([name,[host]])=>{
 const url='https://'+host
 try{
 const res=await fetch(url,{signal:AbortSignal.timeout(6000)})
 if(!res.ok)throw Error(String(res.status))
 const xml=new TextDecoder(res.headers.get('content-type')?.includes('1251')?'windows-1251':'utf8').decode(await res.arrayBuffer())
 return parse(xml,name)
 }catch(e){console.warn(name,e.message);return []}
 }))
 const data=merge(groups.flat())
 return Response.json(data,{status:data.length?200:503,headers:{'Cache-Control':'public, max-age=300, s-maxage=900','Access-Control-Allow-Origin':'*'}})
}

// Compare significant words only within a two-day window.
export function merge(items,now=Date.now()){
 const urls=new Set(),titles=new Set(),index=new Map(),output=[]
 for(const item of items.sort((a,b)=>b.date-a.date)){
  if(item.date<now-7*86400000||item.date>now+300000||!sources[item.source]||skip.test(item.title))continue
  let link
  try{link=new URL(item.url)}catch{continue}
  if(link.protocol!=='https:')continue
  link.hash=''
  for(const key of [...link.searchParams.keys()])if(/^utm_|^from$|^ref$/i.test(key))link.searchParams.delete(key)
  const title=item.title.toLowerCase().replaceAll('ё','е').match(/[а-яa-z0-9]+/g)?.join(' ')
  if(!title||urls.has(link.href)||titles.has(title))continue
  const words=new Set(title.split(' ').filter(w=>w.length>2||/\d/.test(w)))
  const counts=new Map()
  for(const word of words)for(const prev of index.get(word)||[]){
   if(prev.date-item.date<172800000)counts.set(prev,(counts.get(prev)||0)+1)
  }
  if([...counts].some(([prev,n])=>n>=5&&n>=.8*Math.max(words.size,prev.size)))continue
  const rec={date:item.date,size:words.size}
  for(const word of words){
   if(!index.has(word))index.set(word,[])
   index.get(word).push(rec)
  }
  urls.add(link.href)
  titles.add(title)
  output.push(item)
 }
 return output
}
