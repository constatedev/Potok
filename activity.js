import {createElement,UserRound,Clock3,ExternalLink} from 'lucide'

const key='potok:activity'
const profile=document.createElement('button')
profile.id='profile'
profile.title='Моя статистика'
profile.setAttribute('aria-label',profile.title)
profile.setAttribute('aria-controls','activity')
profile.setAttribute('aria-expanded','false')
profile.append(createElement(UserRound))
const panel=document.createElement('div')
panel.hidden=true
panel.id='activity'
panel.setAttribute('role','region')
panel.setAttribute('aria-label',profile.title)
panel.innerHTML=`<h2>Моя статистика</h2>
<div class="period"><button>Сегодня</button><button>За всё время</button></div>
<div class="metric"><span>Время прокрутки</span><em></em></div>
<div class="metric"><span>Открыто ссылок</span><em></em></div>
<p>Данные хранятся только в этом браузере.</p>`
document.querySelector('aside').append(profile,panel)
const metrics=panel.querySelectorAll('.metric')
metrics[0].prepend(createElement(Clock3))
metrics[1].prepend(createElement(ExternalLink))
const periods=panel.querySelectorAll('button')
let total=false
const empty=()=>({ms:0,opens:0})
function read(){
 const day=new Date().toDateString()
 const stats=JSON.parse(localStorage.getItem(key)||'null')||{all:empty()}
 if(stats.day!==day){stats.day=day;stats.today=empty()}
 return stats
}
function duration(ms){
 const s=Math.floor(ms/1000)
 if(s>=3600)return Math.floor(s/3600)+' ч '+Math.floor(s/60)%60+' мин'
 return s>=60?Math.floor(s/60)+' мин '+s%60+' с':s+' с'
}
function display(){
 if(panel.hidden)return
 const data=read()[total?'all':'today']
 periods.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(total))))
 metrics[0].lastElementChild.textContent=duration(data.ms)
 metrics[1].lastElementChild.textContent=data.opens
}
function add(ms,opens){
 const stats=read()
 for(const data of [stats.today,stats.all]){
  data.ms+=Math.round(ms)
  data.opens+=opens
 }
 localStorage.setItem(key,JSON.stringify(stats))
 display()
}
let started=null,last=0,timeout
function finish(){
 if(started===null)return
 const elapsed=Math.min(performance.now(),last+1000)-started
 started=null
 clearTimeout(timeout)
 add(elapsed,0)
}
window.addEventListener('scroll',()=>{
 if(document.hidden||!panel.hidden)return
 const now=performance.now()
 if(started!==null&&now-last>1000)finish()
 started??=now
 last=now
 clearTimeout(timeout)
 timeout=setTimeout(finish,1000)
},{passive:true})
window.addEventListener('pagehide',finish)
document.addEventListener('visibilitychange',()=>document.hidden?finish():display())
window.addEventListener('storage',display)
for(const name of ['click','auxclick']){
 document.addEventListener(name,event=>{
  if(event.button===(name==='click'?0:1)&&event.target.closest('#grid article a[href]')){
   finish()
   add(0,1)
  }
 })
}
function show(open){
 finish()
 panel.hidden=!open
 profile.setAttribute('aria-expanded',String(open))
 display()
}
profile.onclick=()=>show(panel.hidden)
periods.forEach((b,i)=>b.onclick=()=>{total=Boolean(i);display()})
for(const event of ['click','focusin'])document.addEventListener(event,e=>{
 if(!panel.hidden&&!panel.contains(e.target)&&!profile.contains(e.target))show(false)
},true)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!panel.hidden){show(false);profile.focus()}
})
