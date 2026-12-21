const root=self.registration.scope
const cacheName='potok-v1-'+root
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.url===root+'news.json')return
 if(req.method!=='GET'||!req.url.startsWith(root)||req.url.includes('/api/'))return
 const asset=/\.(webp|jpg|woff2|js|css)$/.test(req.url)
 const key=req.mode==='navigate'?root:req
 async function load(){
  const cache=await caches.open(cacheName)
  const hit=await cache.match(key)
  if(hit&&asset)return hit
  try{
   const res=await fetch(req)
   if(res.ok){
    const copy=res.clone()
    cache.put(key,copy).then(async()=>{
     const keys=await cache.keys()
     if(keys.length>160)await Promise.all(keys.filter(k=>k.url.endsWith('.webp')).slice(0,40).map(k=>cache.delete(k)))
    }).catch(()=>{})
   }
   return res.ok?res:hit||res
  }catch(e){if(hit)return hit;throw e}
 }
 event.respondWith(load())
})
self.addEventListener('message',event=>{
 if(event.data!=='warm')return
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  const html=await fetch(root)
  if(!html.ok)return
  const body=await html.clone().text()
  const files=[...body.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(m=>m[1])
  await cache.addAll(files)
  await cache.put(root,html)
 })())
})
