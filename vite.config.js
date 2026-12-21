import {news} from './feeds.js'
export default {base:'./',plugins:[{name:'rss',configureServer(server){
 server.middlewares.use('/api/news',async (_,res)=>{
 const r=await news()
 res.writeHead(r.status,{'Content-Type':'application/json'})
 res.end(await r.text())
 })
}}]}
