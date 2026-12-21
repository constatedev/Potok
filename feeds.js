import {XMLParser} from 'fast-xml-parser'
const feeds={
 'Naked Science':'https://naked-science.ru/feed',
 'N + 1':'https://nplus1.ru/rss',
 'Хабр':'https://habr.com/ru/rss/news/',
 'Hi-News':'https://hi-news.ru/feed'
}
const skip=/полит|президент|депутат|санкци|правительств|выбор[аыо]|военн|войн|оружи|боеприпас|министр|кремл|путин|трамп|украин|нато\b|госдум|конгресс|парламент|израил|террор|рецепт|кулинар|приготов|блюд|салат|пирог|выпеч|готовить|скидк|распродаж|промокод/i
const rules=[
 [/космо|звезд|звёзд|орбит|телескоп|starship|планет|лун[ыан]|солнц|галактик|астрон/i,1,5],
 [/кошк|собак|шимпанзе|птиц|деревь|лес[ау]|растен|животн|свинь|моллюск|кит[аы]|динозавр|океан|биолог/i,3,8],
 [/игр[уыао]|гейм|playstation|steam|xbox/i,4,4],
 [/автомобил|электрокар|tesla|спидометр/i,5,3],
 [/робот|андроид|процессор|компьютер|технологи|смартфон|нейро(сет|морф)|google|apple|nvidia|openai|android|\bai\b|\sии(\s|$)|llm/i,0,10]
]
export function parse(xml,source){
 const items=new XMLParser({ignoreAttributes:false,processEntities:false}).parse(xml).rss.channel.item
 return [items].flat().filter(Boolean).flatMap(x=>{
 const title=String(x.title).replaceAll('&amp;','&').replaceAll('&quot;','"').replace(/\s+/g,' ').trim()
 const url=String(x.link).replaceAll('&amp;','&')
 const date=Date.parse(x.pubDate)
 if(!/^https:\/\//.test(url)||!date||skip.test(title+' '+String(x.description).replace(/<[^>]*>/g,'')))return []
 const match=rules.find(([re])=>re.test(title))
 if(!match&&['Хабр','Hi-News'].includes(source))return []
 const [,topic,photo]=match||[null,2,6]
 const img=x['media:content']?.['@_url']||x.enclosure?.['@_url']
 return [{source,title,url,date,topic,photo,img:img?.startsWith('https://')?img:null}]
 })
}
export async function news(){
 const groups=await Promise.all(Object.entries(feeds).map(async ([name,url])=>{
 try{
 const res=await fetch(url,{signal:AbortSignal.timeout(6000)})
 return res.ok?parse(await res.text(),name):[]
 }catch{return []}
 }))
 const data=groups.flat().sort((a,b)=>b.date-a.date)
 return Response.json(data,{status:data.length?200:503,headers:{'Cache-Control':'public, max-age=300, s-maxage=900','Access-Control-Allow-Origin':'*'}})
}
