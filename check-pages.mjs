import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {extname} from 'node:path'
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{
 const file=req.url.slice(7)||'index.html'
 if(!req.url.startsWith('/potok/')||file.includes('..'))return res.writeHead(404).end()
 try{
 const data=await readFile('dist/'+file)
 res.writeHead(200,{'Content-Type':types[extname(file)]}).end(data)
 }catch{res.writeHead(404).end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 const base='http://127.0.0.1:'+server.address().port+'/potok/'
 await page.route('https://**',route=>route.abort())
 const errors=[]
 page.on('response',r=>{if(!r.ok())errors.push(r.url())})
 const response=page.waitForResponse(base+'news.json')
 await page.goto(base)
 const data=await (await response).json()
 await page.waitForFunction(title=>document.querySelector('h3')?.textContent===title,data[0].title)
 await page.waitForFunction(()=>document.querySelector('img')?.naturalWidth>0)
 assert.deepEqual(errors,[])
 assert.equal(await page.locator('#grid').evaluate(e=>getComputedStyle(e).display),'grid')
 console.log('OK /potok/',data.length)
}finally{await browser.close();server.close()}
