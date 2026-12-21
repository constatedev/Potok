import {chromium} from 'playwright'
const path=process.cwd()+'/dist'
const ctx=await chromium.launchPersistentContext('',{executablePath:'/usr/bin/chromium',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:["--enable-unsafe-extension-debugging"]})
try{
const p=await ctx.newPage()
const session=await ctx.browser().newBrowserCDPSession()
const {id}=await session.send("Extensions.loadUnpacked",{path})
await p.goto('chrome-extension://'+id+'/index.html')
await p.waitForSelector('article',{timeout:3000})
console.log(id,await p.locator('article').count())
}finally{await ctx.close()}
