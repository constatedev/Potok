const install=document.querySelector('#install')
const guide=document.querySelector('#guide')
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone
if(location.protocol==='chrome-extension:'||standalone)install.hidden=true
else{
 let promptEvent
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  promptEvent=event
  guide.hidden=true
 })
 window.addEventListener('appinstalled',()=>{install.hidden=guide.hidden=true})
 install.onclick=async()=>{
  if(promptEvent){
   const event=promptEvent
   promptEvent=null
   await event.prompt()
   return
  }
  guide.hidden=false
  guide.textContent=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
   ?'В Safari нажмите «Поделиться» → «На экран Домой».'
   :'Откройте сайт в Chrome. В меню ⋮ выберите «Установить приложение» или «Добавить на главный экран». На компьютере также доступен значок установки в адресной строке.'
 }
}
if('serviceWorker' in navigator&&location.protocol!=='chrome-extension:'&&import.meta.env.PROD){
 navigator.serviceWorker.register('./sw.js').then(async()=>{
  if(navigator.serviceWorker.controller)return
  await navigator.serviceWorker.ready
  if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}))
  navigator.serviceWorker.controller.postMessage('warm')
 }).catch(console.warn)
}
