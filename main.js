import './activity.js'
import './install.js'
import {cover} from './art.js'
if(location.protocol==="chrome-extension:")document.body.classList.add("popup")
import '@fontsource-variable/manrope'
import {createElement,ArrowUp,Share2,Bookmark,Newspaper,Search,Moon,Sun,SlidersHorizontal,RefreshCw,LayoutGrid,Cpu,Orbit,FlaskConical,Leaf,Gamepad2,Car,Film,Smartphone,Brain,Globe,Ellipsis,X,Link,EyeOff} from 'lucide'
import seed from './seed.json'
const $=s=>document.querySelector(s)
const topics=['Технологии','Космос','Наука','Природа','Игры','Авто','Кино','Гаджеты','ИИ','Интернет']
const colors=['#7054ec','#417ce3','#db7327','#14a077','#cf49a1','#d45048','#9550ba','#2080ad','#5961db','#168381']
const logos={'Naked Science':['NS','#192338'],'N + 1':['N+','#eb393e'],'Хабр':['H','#548799'],'Hi-News':['Hi','#3475d4']}
const initial=JSON.parse($('#initial')?.textContent||'null')
let state=JSON.parse(localStorage.potok||'{"saved":[],"hidden":[],"off":[]}'),feed=initial||JSON.parse(localStorage.cache||'null')||seed
let tab=false,filter=-1,timer
const save=()=>localStorage.potok=JSON.stringify(state)
const input=$('input')
function toast(s){
 $('output').textContent=s
 $('output').hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>$('output').hidden=true,3000)
}
function button(el,icon,label,fn,visible=false){
 const b=el?$(el):document.createElement('button')
 b.replaceChildren(createElement(icon))
 if(visible)b.append(label)
 else b.title=label
 b.setAttribute('aria-label',label)
 b.onclick=fn
 return b
}
function page(saved){
 tab=saved
 filter=-1
 input.value=''
 input.hidden=true
 render()
 window.scrollTo(0,0)
}
button('#home',Newspaper,'Лента',()=>page(false),true)
button('#saved',Bookmark,'Закладки',()=>page(true),true)
button('#search',Search,'Поиск',()=>{
 input.hidden=!input.hidden
 input.value=''
 if(!input.hidden){window.scrollTo(0,0);input.focus({preventScroll:true})}
 render()
})
input.oninput=render
input.onkeydown=e=>{if(e.key==='Escape')$('#search').click()}
function theme(){
 document.body.classList.toggle('dark',!!state.dark)
 button('#theme',state.dark?Sun:Moon,state.dark?'Светлая тема':'Тёмная тема',()=>{
 state.dark=!state.dark
 save()
 theme()
 })
}
theme()
button('#settings',SlidersHorizontal,'Настройки',()=>{
 $('#options').replaceChildren(...topics.map((name,i)=>{
 const label=document.createElement('label'), check=document.createElement('input')
 check.type='checkbox'
 check.checked=!state.off.includes(i)
 check.onchange=()=>{
 state.off=check.checked?state.off.filter(x=>x!==i):[...state.off,i]
 filter=-1
 save()
 render()
 }
 label.append(check,name)
 return label
 }))
 $('dialog').showModal()
})
button('#close',X,'Закрыть',()=>$('dialog').close())
$('#restore').onclick=()=>{state.hidden=[];save();render();$('dialog').close();toast('Скрытые статьи восстановлены')}
function age(date){
 const m=Math.floor((Date.now()-date)/60000)
 if(m<0||m>=1440)return new Date(date).toLocaleDateString('ru',{day:'numeric',month:'short'})
 return m<1?'только что':m<60?m+' мин назад':Math.floor(m/60)+' ч назад'
}
const imageWatch=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(!entry.isIntersecting)continue
  const img=entry.target
  imageWatch.unobserve(img)
  setTimeout(()=>{
   if(img.isConnected&&!img.naturalWidth)img.showFallback()
  },4000)
 }
},{rootMargin:'250px'})
function card(item,index=0){
 const {url,topic,title,date,photo,img,source}=item
 const el=document.createElement('article')
 el.innerHTML='<a target="_blank" rel="noopener noreferrer"><img alt=""><div class="meta"><b></b><span></span><time></time></div><h3></h3></a><footer><small></small></footer>'
 el.querySelector('a').href=url
 const pic=el.querySelector('img')
 pic.loading=index<3?'eager':'lazy'
 pic.decoding='async'
 pic.referrerPolicy='no-referrer'
 const fallback=()=>{pic.onerror=null;pic.loading='eager';pic.src=cover(item)}
 pic.showFallback=fallback
 if(img)imageWatch.observe(pic)
 pic.onerror=()=>{pic.onerror=fallback;if(item.original)pic.src=item.original;else fallback()}
 const imageURL=img?.startsWith('./')&&import.meta.env.VITE_NEWS_URL?new URL(img,import.meta.env.VITE_NEWS_URL).href:img
 pic.src=imageURL||(seed.some(s=>s.url===url)?'./'+photo+'.jpg':cover(item))
 const logo=el.querySelector('b')
 logo.textContent=logos[source]?.[0]||source.slice(0,2)
 logo.style.background=logos[source]?.[1]||colors[topic]
 el.querySelector('span').textContent=source
 el.querySelector('time').textContent=age(date)
 el.querySelector('h3').textContent=title
 const tag=el.querySelector('small')
 tag.textContent=topics[topic]
 tag.style.setProperty('--color',colors[topic])
 const marked=state.saved.some(x=>x.url===url)
 const mark=button(null,Bookmark,marked?'Убрать из закладок':'В закладки',()=>{
 state.saved=marked?state.saved.filter(x=>x.url!==url):[item,...state.saved]
 save()
 if(tab)render()
 else el.replaceWith(card(item))
 toast(marked?'Удалено из закладок':'Добавлено в закладки')
 })
 mark.className=marked?'mark active':'mark'
 el.append(mark)
 const menu=document.createElement('div')
 menu.className='menu'
 menu.hidden=true
 const copyLink=async()=>{
 try{await navigator.clipboard.writeText(url);toast('Ссылка скопирована')}catch{prompt('Ссылка',url)}
 }
 menu.append(button(null,Link,'Скопировать ссылку',copyLink,true))
 const share=button(null,Share2,'Поделиться',async()=>{
  if(navigator.share){
   try{await navigator.share({title,url});return}
   catch(error){if(error.name==='AbortError')return}
  }
  await copyLink()
 })
 share.className='share'
 el.querySelector('footer').append(share)
 if(!tab)menu.append(button(null,EyeOff,'Скрыть статью',()=>{
 state.hidden.push(url)
 save()
 render()
 },true))
 el.querySelector('footer').append(button(null,Ellipsis,'Действия',e=>{
 e.stopPropagation()
 const open=menu.hidden
 dismiss()
 menu.hidden=!open
 }),menu)
 return el
}
function dismiss(){document.querySelectorAll('.menu').forEach(m=>m.hidden=true)}
document.onclick=dismiss
document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()})
const more=document.createElement('button')
more.id='more'
more.textContent='Показать ещё'
$('#grid').after(more)
let pending=[],shown=0
function appendBatch(){
 const batch=pending.slice(shown,shown+24)
 $('#grid').append(...batch.map((x,i)=>card(x,shown+i)))
 shown+=batch.length
 more.hidden=shown>=pending.length
}
more.onclick=appendBatch
new IntersectionObserver(entries=>{
 if(entries.some(entry=>entry.isIntersecting)&&!more.hidden)appendBatch()
},{rootMargin:'500px'}).observe(more)
function render(preserve=false){
 $('#home').classList.toggle('selected',!tab)
 $('#saved').classList.toggle('selected',tab)
 $('h1').textContent=tab?'Закладки':'Для вас'
 $('#refresh').hidden=tab
 const list=tab?state.saved:feed.filter(x=>!state.off.includes(x.topic)&&!state.hidden.includes(x.url))
 $('#chips').replaceChildren(...['Все',...topics].flatMap((t,n)=>{
 const i=n-1
 if(i>=0&&!list.some(x=>x.topic===i)&&filter!==i)return []
 const b=button(null,[LayoutGrid,Cpu,Orbit,FlaskConical,Leaf,Gamepad2,Car,Film,Smartphone,Brain,Globe][n],t,()=>{filter=i;render();window.scrollTo(0,0)},true)
 b.classList.toggle('selected',filter===i)
 return [b]
 }))
 const items=list.filter(x=>(filter===-1||x.topic===filter)&&(x.title+' '+x.source).toLowerCase().includes(input.value.trim().toLowerCase()))
 pending=items
 const keep=preserve===true&&shown>0&&items.length>=shown&&
  [...document.querySelectorAll('#grid a')].every((link,i)=>link.href===new URL(items[i].url).href)
 if(keep){
  more.hidden=shown>=items.length
  if(!more.hidden&&more.getBoundingClientRect().top<innerHeight+500)appendBatch()
  return
 }
 shown=0
 imageWatch.disconnect()
 $('#grid').replaceChildren()
 appendBatch()
 if(!items.length)$('#grid').textContent=input.value?'Ничего не найдено':tab?'Здесь появятся сохранённые статьи':'Нет статей. Попробуйте изменить настройки ленты.'
}
async function refresh(manual){
 const btn=$('#refresh')
 btn.disabled=true
 try{
 const endpoint=import.meta.env.VITE_NEWS_URL||(import.meta.env.MODE==='pages'?'./news.json':'/api/news')
 const res=await fetch(endpoint,{cache:'no-cache',signal:AbortSignal.timeout(4500)})
 const data=await res.json()
 if(!res.ok||!data.length)throw Error()
 const fresh=JSON.stringify(data)
 if(fresh!==JSON.stringify(feed)){
  feed=data
  try{localStorage.cache=fresh}catch{localStorage.removeItem('cache')}
  if(!tab)render(true)
  if(manual)toast('Лента обновлена')
 }else if(manual)toast('Новых статей пока нет')
 }catch{if(manual)toast('Источники недоступны. Показана сохранённая лента')}
 finally{btn.disabled=false}
}
button('#refresh',RefreshCw,'Обновить',()=>refresh(true),true)
render()
if(initial){
 try{
  const cached=JSON.parse(localStorage.cache||'[]')
  if(cached.length>initial.length&&initial.every((x,i)=>x.url===cached[i].url)){
   feed=cached
   render(true)
  }
 }catch{}
}
refresh(false)
setInterval(()=>{if(!document.hidden&&scrollY<100&&!$('#refresh').disabled)refresh(false)},300000)

const toTop=button(null,ArrowUp,'Наверх',()=>{
 $('#home').focus({preventScroll:true})
 window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
})
toTop.id='toTop'
document.body.append(toTop)
function updateTopButton(){
 const hidden=window.scrollY<400
 if(toTop.hidden!==hidden)toTop.hidden=hidden
}
window.addEventListener('scroll',updateTopButton,{passive:true})
updateTopButton()
