import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {extname} from 'node:path'
const types={'.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{
 const file=req.url.slice(7)||'index.html'
 if(!req.url.startsWith('/potok/')||file.includes('..'))return res.writeHead(404).end()
 try{
 const data=await readFile('dist/'+file)
 res.writeHead(200,{'Content-Type':types[extname(file)]}).end(data)
 }catch{res.writeHead(404).end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launchPersistentContext('',{executablePath:'/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 const base='http://127.0.0.1:'+server.address().port+'/potok/'
 await page.context().route('https://**',route=>route.abort())
 const errors=[]
 await page.emulateMedia({reducedMotion:"no-preference"})
 await page.setViewportSize({width:390,height:820})
 page.on('response',r=>{if(!r.ok())errors.push(r.url())})
 page.setDefaultTimeout(6000)
 await page.goto(base)
 const data=JSON.parse(await readFile('dist/news.json','utf8'))
 await page.waitForFunction(title=>document.querySelector('h3')?.textContent===title,data[0].title)
 await page.waitForFunction(()=>document.querySelector('img')?.naturalWidth>0)
 assert.deepEqual(errors,[])
 assert.equal(await page.locator('#grid').evaluate(e=>getComputedStyle(e).display),'grid')
 if(data.length>24){
  for(const width of [390,1280]){
   await page.setViewportSize({width,height:820})
   assert(await page.locator("#toTop").isHidden())
   await page.evaluate(()=>window.scrollTo(0,1100))
   await page.waitForSelector("#toTop:visible")
   const header=await page.locator("header").boundingBox()
   assert.equal(header.y,0)
   assert.equal((await page.locator("#chips").boundingBox()).y,header.height)
   await page.click("#toTop")
   await page.waitForFunction(()=>scrollY===0)
  }
  await page.setViewportSize({width:390,height:820})
  assert.equal(await page.locator('article').count(),24)
  await page.waitForSelector('#more:visible')
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight))
  await page.waitForFunction(()=>document.querySelectorAll('article').length>24)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth===390))
  await page.evaluate(()=>window.scrollTo(0,0))
 }
 for(const width of [320,390,1280]){
  await page.setViewportSize({width,height:820})
  await page.click('#profile')
  const box=await page.locator('#activity').boundingBox()
  assert(box.x>=0&&box.x+box.width<=width)
  await page.keyboard.press('Escape')
  assert(await page.locator('#activity').isHidden())
 }
 await page.setViewportSize({width:390,height:820})
 const first=page.locator('article a').first()
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:async data=>window.shared=data,configurable:true}))
 await page.locator('.share').first().click()
 assert.equal(await page.evaluate(()=>window.shared.url),await first.getAttribute('href'))
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined}))
 await page.context().grantPermissions(['clipboard-write','clipboard-read'])
 await page.locator('.share').first().click()
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),await first.getAttribute('href'))
 await page.mouse.wheel(0,200)
 await page.waitForTimeout(1250)
 await page.click('#profile')
 assert.notEqual(await page.locator('.metric em').first().innerText(),'0 с')
 assert.equal(await page.locator('.metric em').last().innerText(),'0')
 await page.keyboard.press('Escape')
 const [popup]=await Promise.all([page.waitForEvent('popup'),first.click()])
 await popup.close()
 await page.reload({waitUntil:'domcontentloaded'})
 await page.click('#profile')
 await page.getByText('За всё время',{exact:true}).click()
 assert.equal(await page.locator('.metric em').last().innerText(),'1')
 await page.keyboard.press('Escape')
 console.log('Profile and share OK')
 const cdp=await page.context().newCDPSession(page)
 const manifest=await cdp.send('Page.getAppManifest')
 assert.deepEqual(manifest.errors,[])
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors,[])
 await page.getByRole('button',{name:'Наука',exact:true}).click()
 const pics=await page.locator('article img').evaluateAll(nodes=>nodes.map(i=>i.src))
 assert.equal(new Set(pics).size,pics.length)
 await page.evaluate(()=>document.querySelectorAll('article img').forEach(i=>i.loading='eager'))
 for(const img of await page.locator("article img").all())await img.scrollIntoViewIfNeeded()
 await page.waitForFunction(count=>[...document.images].slice(0,count).every(i=>i.naturalWidth>0),pics.length)
 console.log('OK /potok/',data.length,'Science',pics.length)
 await page.waitForFunction(async()=>!!await caches.match(location.href))
 await page.context().setOffline(true)
 await page.reload({waitUntil:'domcontentloaded'})
 await page.waitForSelector('article')
 console.log('Offline OK')
}finally{await browser.close();server.close()}
